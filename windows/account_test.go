package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type roundTrip func(*http.Request) (*http.Response, error)

func (f roundTrip) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func TestDesktopAccount(t *testing.T) {
	calls := 0
	bridge := accountHandler(&http.Client{Transport: roundTrip(func(r *http.Request) (*http.Response, error) {
		calls++
		if r.URL.Scheme != "https" || r.URL.Hostname() == "" || r.Header.Get("apikey") == "" || r.Header.Get("Cookie") != "" {
			t.Fatal("unsafe upstream request")
		}
		if r.URL.Path == "/auth/v1/token" {
			if r.URL.RawQuery != "grant_type=password" {
				t.Fatal("missing grant")
			}
			body, _ := io.ReadAll(r.Body)
			if string(body) != "{}" {
				t.Fatal("body lost")
			}
		} else if r.Header.Get("Authorization") != "Bearer test" {
			t.Fatal("missing session")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader("{}"))}, nil
	})})
	send := func(method, path, from, site string, expected int) {
		req := httptest.NewRequest(method, origin+accountPrefix+path, strings.NewReader("{}"))
		req.Header.Set("Origin", from)
		req.Header.Set("Sec-Fetch-Site", site)
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Tracube-Client", "desktop")
		req.Header.Set("Cookie", "local=ignored")
		req.Header.Set("Authorization", "Bearer test")
		rec := httptest.NewRecorder()
		bridge(rec, req)
		if rec.Code != expected || rec.Header().Get("Cache-Control") != "no-store" {
			t.Fatalf("%s %d", path, rec.Code)
		}
	}
	send("POST", "/auth/v1/token?grant_type=password", origin, "same-origin", 200)
	send("GET", "/rest/v1/tracube_solves?select=id", "", "same-origin", 200)
	send("POST", "/auth/v1/token", "https://example.org", "same-origin", 403)
	send("GET", "/rest/v1/tracube_solves", "", "cross-site", 403)
	send("POST", "/auth/v1/admin/users", origin, "same-origin", 403)
	send("POST", "/auth/v1/token", "", "same-origin", 403)
	if calls != 2 {
		t.Fatal("unexpected network call")
	}
}
