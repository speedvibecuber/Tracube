package main

import (
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"
)

func TestLocal(t *testing.T) {
	h := localSite()
	get := func(url string, status int) string {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest("GET", url, nil))
		if rec.Code != status {
			t.Fatalf("%s status %d", url, rec.Code)
		}
		return rec.Body.String()
	}
	page := get(origin+"/", 200)
	paths := regexp.MustCompile(`(?:src|href)="(/[^"]+)"`).FindAllStringSubmatch(page, -1)
	if len(paths) < 3 {
		t.Fatal("missing assets")
	}
	for _, p := range paths {
		get(origin+p[1], 200)
	}
	if !strings.Contains(page, "Tracube") {
		t.Fatal("missing title")
	}
	get("http://untrusted.invalid/", 403)
	get(origin+"/private/", 404)
}
