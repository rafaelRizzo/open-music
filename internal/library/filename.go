package library

import "strings"

const maxName = 100 // em runas: sobra folga para a pasta e a extensão no limite do Windows

// FileName deixa o texto seguro como nome de arquivo no Windows e em pendrive FAT32.
func FileName(text string) string {
	clean := strings.Map(func(r rune) rune {
		if r < 32 || strings.ContainsRune(`<>:"/\|?*`, r) {
			return -1
		}
		return r
	}, text)
	if runes := []rune(clean); len(runes) > maxName {
		clean = string(runes[:maxName])
	}
	clean = strings.Trim(clean, " .")
	switch base, _, _ := strings.Cut(strings.ToUpper(clean), "."); {
	case clean == "":
		return "sem nome"
	case base == "CON" || base == "PRN" || base == "AUX" || base == "NUL",
		len(base) == 4 && (strings.HasPrefix(base, "COM") || strings.HasPrefix(base, "LPT")):
		return "_" + clean // nome reservado do Windows
	}
	return clean
}
