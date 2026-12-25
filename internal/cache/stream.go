package cache

import (
	"context"
	"io"
	"net/http"
	"os"
	"time"
)

const HeadBytes = 1 << 20 // ~1 min de AAC

// o navegador puxaria a faixa toda de uma vez: depois da rajada (~2 min de AAC) o servidor segura
// em 64 KB/s, 4x o tempo real, folga para tocar em 2x sem gastar a rede à toa
const (
	burstBytes = 2 << 20
	bytesRate  = 64 << 10
)

type paced struct {
	io.ReadSeeker
	ctx         context.Context
	burst, rate int
	served      int
}

func (p *paced) Read(b []byte) (int, error) {
	n, err := p.ReadSeeker.Read(b)
	if p.served += n; p.served > p.burst {
		select {
		case <-p.ctx.Done():
			return 0, p.ctx.Err()
		case <-time.After(time.Duration(min(n, p.served-p.burst)) * time.Second / time.Duration(p.rate)):
		}
	}
	return n, err
}

// hybrid lê os primeiros bytes de head e, depois deles, de remote.
type hybrid struct {
	head     []byte
	remote   io.ReadSeeker
	off, pos int64 // off: leitura pedida; pos: onde o remote está
	size     int64
}

func newHybrid(head []byte, remote io.ReadSeeker) (*hybrid, error) {
	size, err := remote.Seek(0, io.SeekEnd)
	if err != nil {
		return nil, err
	}
	return &hybrid{head: head, remote: remote, pos: -1, size: size}, nil
}

func (h *hybrid) Seek(offset int64, whence int) (int64, error) {
	switch whence {
	case io.SeekCurrent:
		offset += h.off
	case io.SeekEnd:
		offset += h.size
	}
	h.off = max(offset, 0)
	return h.off, nil
}

func (h *hybrid) Read(p []byte) (int, error) {
	if h.off >= h.size {
		return 0, io.EOF
	}
	if h.off < int64(len(h.head)) {
		n := copy(p, h.head[h.off:])
		h.off += int64(n)
		return n, nil
	}
	// só reposiciona quando pulou: em sequência, o S3 segue a mesma resposta
	if h.pos != h.off {
		if _, err := h.remote.Seek(h.off, io.SeekStart); err != nil {
			return 0, err
		}
	}
	n, err := h.remote.Read(p)
	h.off += int64(n)
	h.pos = h.off
	return n, err
}

type RemoteFunc func(ctx context.Context, id string) (io.ReadSeekCloser, error)

func (c *Cache) stream(w http.ResponseWriter, r *http.Request, id, contentType string) {
	if c.remote == nil {
		http.NotFound(w, r)
		return
	}
	obj, err := c.remote(r.Context(), id)
	if err != nil {
		http.Error(w, "sem conexão", http.StatusBadGateway)
		return
	}
	defer obj.Close()
	head, _ := os.ReadFile(c.path(Auto, id+".head")) // ausente = tudo do S3
	h, err := newHybrid(head, obj)
	if err != nil {
		http.Error(w, "sem conexão", http.StatusBadGateway)
		return
	}
	w.Header().Set("Content-Type", contentType)
	http.ServeContent(w, r, "", time.Time{}, &paced{ReadSeeker: h, ctx: r.Context(), burst: burstBytes, rate: bytesRate})
}
