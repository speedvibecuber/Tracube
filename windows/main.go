// Tracube for Windows. The embedded site runs on an origin reserved for this
// installation. Chromium provides the GPU renderer, local DB and Web Bluetooth.
package main

import (
	"bytes"
	"embed"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

//go:embed all:site
var files embed.FS

const address = "127.0.0.1:31653"
const origin = "http://" + address

func localSite() http.Handler {
	root, err := fs.Sub(files, "site")
	if err != nil {
		panic(err)
	}
	account := accountHandler(&http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }})
	handler := http.FileServer(http.FS(root))
	index, err := fs.ReadFile(root, "index.html")
	if err != nil {
		panic(err)
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != address {
			http.Error(w, "Forbidden", 403)
			return
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		if strings.HasPrefix(r.URL.Path, accountPrefix+"/") {
			account(w, r)
			return
		}
		if r.Method != "GET" && r.Method != "HEAD" {
			http.Error(w, "Forbidden", 403)
			return
		}
		if strings.HasSuffix(r.URL.Path, "/") || r.URL.Path == "/index.html" {
			if r.URL.Path != "/" && r.URL.Path != "/index.html" {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Cache-Control", "no-store")
			http.ServeContent(w, r, "index.html", time.Time{}, bytes.NewReader(index))
			return
		}
		handler.ServeHTTP(w, r)
	})
}
func locateBrowser() string {
	for _, rel := range []string{"Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"} {
		for _, dir := range []string{"ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"} {
			base := os.Getenv(dir)
			if !filepath.IsAbs(base) {
				continue
			}
			path := filepath.Join(base, filepath.FromSlash(rel))
			if f, err := os.Stat(path); err == nil && !f.IsDir() {
				return path
			}
		}
	}
	return ""
}
func launch() error {
	browser := locateBrowser()
	if browser == "" {
		return fmt.Errorf("Installez Google Chrome ou Microsoft Edge pour lancer Tracube.")
	}
	base, err := os.UserCacheDir()
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp4", address)
	if err != nil {
		return fmt.Errorf("Tracube est déjà ouvert ou le port local 31653 est occupé.")
	}
	server := &http.Server{Handler: localSite(), ReadHeaderTimeout: 5 * time.Second}
	defer server.Close()
	go server.Serve(listener)
	// A separate profile keeps the process alive until its last window closes.
	cmd := exec.Command(browser, "--app="+origin+"/", "--user-data-dir="+filepath.Join(base, "Tracube", "Profil"), "--no-first-run", "--no-default-browser-check", "--disable-background-mode", "--window-size=1380,870")
	return cmd.Run()
}
func main() {
	if err := launch(); err != nil {
		alert(err.Error())
	}
}
