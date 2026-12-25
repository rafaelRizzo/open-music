// Escolhas da tela, guardadas em disco.
package app

func (a *App) LoadPrefs() map[string]string { return a.cache.Prefs() }

func (a *App) SavePrefs(prefs map[string]string) error { return a.cache.SavePrefs(prefs) }
