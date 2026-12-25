// Package tray é o ícone na bandeja do Windows.
// No macOS não há ícone: o systray trocaria o delegate do Wails e rodaria fora da thread
// principal. Fechar esconde o app e o Dock o traz de volta (main.go).
package tray

// Show não faz nada no macOS.
func Show([]byte, func(), func()) {}

// Remove não faz nada no macOS.
func Remove() {}
