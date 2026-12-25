package ytdlp

import "strings"

// Blocked diz se o YouTube está recusando o IP por excesso de pedidos: insistir só prolonga.
func Blocked(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	for _, sign := range []string{"not a bot", "http error 429", "rate-limit"} {
		if strings.Contains(msg, sign) {
			return true
		}
	}
	return false
}
