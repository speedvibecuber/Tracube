package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// The installed UI uses one origin for the app and its account requests.
// Only these endpoints on the build's HTTPS host are reachable. No cookies,
// arbitrary hosts, redirects or CORS permissions are forwarded.
const accountPrefix = "/_tracube"

func accountHandler(client *http.Client) http.HandlerFunc {
	var config struct{ URL, Key string }
	raw, err := files.ReadFile("site/host.json")
	if err != nil || json.Unmarshal(raw, &config) != nil {
		panic("missing account configuration")
	}
	host, err := url.Parse(config.URL)
	if err != nil || host.Scheme != "https" || host.Hostname() == "" || host.User != nil || config.Key == "" {
		panic("invalid account configuration")
	}
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Type", "application/json")
		deny := func() { http.Error(w, `{"error":"denied"}`, http.StatusForbidden) }
		if r.Host != address || r.Header.Get("X-Tracube-Client") != "desktop" ||
			r.Header.Get("Sec-Fetch-Site") != "same-origin" ||
			(r.Header.Get("Origin") != "" && r.Header.Get("Origin") != origin) ||
			r.Method == "POST" && r.Header.Get("Origin") != origin {
			deny()
			return
		}
		path := strings.TrimPrefix(r.URL.Path, accountPrefix)
		switch path {
		case "/rest/v1/tracube_solves":
			if (r.Method != "GET" && r.Method != "POST") || !strings.HasPrefix(r.Header.Get("Authorization"), "Bearer ") {
				deny()
				return
			}
		case "/auth/v1/token", "/auth/v1/logout", "/functions/v1/tracube-account":
			if r.Method != "POST" {
				deny()
				return
			}
		default:
			deny()
			return
		}
		if r.Method == "POST" && r.Header.Get("Content-Type") != "application/json" {
			deny()
			return
		}
		to := *host
		to.Path = path
		to.RawQuery = r.URL.RawQuery
		ctx, cancel := context.WithTimeout(r.Context(), 22*time.Second)
		defer cancel()
		req, err := http.NewRequestWithContext(ctx, r.Method, to.String(), nil)
		if err != nil {
			deny()
			return
		}
		if r.Method == "POST" {
			req.Body = r.Body
			req.ContentLength = r.ContentLength
			req.Header.Set("Content-Type", "application/json")
			if path == "/rest/v1/tracube_solves" {
				req.Header.Set("Prefer", "resolution=merge-duplicates,return=minimal")
			}
		}
		req.Header.Set("apikey", config.Key)
		if auth := r.Header.Get("Authorization"); auth != "" {
			req.Header.Set("Authorization", auth)
		}
		res, err := client.Do(req)
		if err != nil {
			http.Error(w, `{"error":"network"}`, http.StatusBadGateway)
			return
		}
		defer res.Body.Close()
		w.WriteHeader(res.StatusCode)
		io.Copy(w, res.Body)
	}
}
