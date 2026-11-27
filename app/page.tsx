
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AuthNav from "./components/AuthNav";

type Court = {
  id: number;
  name: string;
  location: string;
  price_per_hour: number | string;
  image_url: string | null;
  description: string | null;
};

type SortOption = "default" | "low" | "high";

export default function HomePage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("default");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch badminton courts from MySQL API
  useEffect(() => {
    let active = true;

    async function loadCourts() {
      try {
        const response = await fetch("/api/courts", {
          cache: "no-store",
        });

        const contentType =
          response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
          throw new Error(
            `API returned ${response.status}. Check /api/courts`
          );
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || "Unable to load badminton courts"
          );
        }

        if (active) {
          setCourts(
            Array.isArray(data.courts) ? data.courts : []
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load courts"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadCourts();

    return () => {
      active = false;
    };
  }, []);

  // Search and sort courts
  const filteredCourts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const results = courts.filter((court) => {
      const name = court.name.toLowerCase();
      const location = court.location.toLowerCase();
      const description = (
        court.description || ""
      ).toLowerCase();

      return (
        name.includes(keyword) ||
        location.includes(keyword) ||
        description.includes(keyword)
      );
    });

    if (sort === "low") {
      results.sort(
        (a, b) =>
          Number(a.price_per_hour) -
          Number(b.price_per_hour)
      );
    }

    if (sort === "high") {
      results.sort(
        (a, b) =>
          Number(b.price_per_hour) -
          Number(a.price_per_hour)
      );
    }

    return results;
  }, [courts, search, sort]);

  return (
    <main className="shuttle-home">
      {/* HEADER */}
      <header className="home-header">
        <Link href="/" className="home-brand">
          <span className="home-brand-icon">
            🏸
          </span>

          <span>
            <strong>ShuttleMate</strong>
            <small>BADMINTON COURT BOOKING</small>
          </span>
        </Link>

        <AuthNav />
      </header>

      {/* HERO SECTION */}
      <section className="home-hero">
        <div className="home-hero-content">
          <span className="home-hero-label">
            FIND YOUR PERFECT COURT
          </span>

          <h1>
            Play More.
            <br />
            <span>Book Smarter.</span>
          </h1>

          <p>
            Discover badminton courts, explore available
            venues, and reserve your ideal playing time
            with ShuttleMate.
          </p>

          <div className="home-hero-actions">
            <a
              href="#courts"
              className="home-hero-primary"
            >
              Explore Courts →
            </a>

            <Link
              href="/register"
              className="home-hero-secondary"
            >
              Get Started
            </Link>
          </div>
        </div>

        <div className="home-hero-visual">
          <div className="home-hero-circle">
            <span>🏸</span>
          </div>

          <div className="home-floating-card">
            <span>✓</span>
            Easy Court Booking
          </div>
        </div>
      </section>

      {/* COURT LISTINGS */}
      <section
        id="courts"
        className="home-courts-section"
      >
        <div className="home-section-title">
          <div>
            <span>DISCOVER COURTS</span>

            <h2>
              Available Badminton Courts
            </h2>

            <p>
              Choose a venue that fits your location
              and budget.
            </p>
          </div>

          <span className="home-court-count">
            {filteredCourts.length} Courts
          </span>
        </div>

        {/* SEARCH AND SORT */}
        <div className="home-filter-bar">
          <div className="home-search-box">
            <span>⌕</span>

            <input
              type="search"
              value={search}
              placeholder="Search court name or location..."
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            value={sort}
            onChange={(event) =>
              setSort(
                event.target.value as SortOption
              )
            }
            aria-label="Sort badminton courts"
          >
            <option value="default">
              Sort: Default
            </option>

            <option value="low">
              Price: Low to High
            </option>

            <option value="high">
              Price: High to Low
            </option>
          </select>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="home-state">
            Loading badminton courts...
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="home-state home-error">
            {error}
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading &&
          !error &&
          filteredCourts.length === 0 && (
            <div className="home-state">
              No badminton courts found.
            </div>
          )}

        {/* COURT CARDS */}
        {!loading && !error && (
          <div className="home-court-grid">
            {filteredCourts.map((court) => (
              <article
                key={court.id}
                className="home-court-card"
              >
                {/* COURT IMAGE */}
                <div className="home-court-image">
                  {court.image_url && (
                    <img
                      src={court.image_url}
                      alt={court.name}
                      onError={(event) => {
                        event.currentTarget.style.display =
                          "none";

                        const fallback =
                          event.currentTarget
                            .nextElementSibling;

                        if (
                          fallback instanceof HTMLElement
                        ) {
                          fallback.style.display = "flex";
                        }
                      }}
                    />
                  )}

                  <div
                    className="home-image-fallback"
                    style={{
                      display: court.image_url
                        ? "none"
                        : "flex",
                    }}
                  >
                    🏸
                  </div>

                  <span className="home-court-badge">
                    BADMINTON
                  </span>
                </div>

                {/* COURT INFORMATION */}
                <div className="home-court-info">
                  <h3>{court.name}</h3>

                  <p className="home-court-location">
                    📍 {court.location}
                  </p>

                  <p className="home-court-description">
                    {court.description ||
                      "A great badminton court for your next game."}
                  </p>

                  {/* PRICE AND BOOKING */}
                  <div className="home-court-bottom">
                    <div className="home-court-price">
                      <strong>
                        ฿
                        {Number(
                          court.price_per_hour
                        ).toFixed(0)}
                      </strong>

                      <span>/ hour</span>
                    </div>

                    <Link
                      href={`/book/${court.id}`}
                      className="home-book-button"
                    >
                      Choose Time →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="home-footer">
        <div>
          <strong>
            🏸 ShuttleMate
          </strong>

          <p>
            Find courts. Book time. Enjoy badminton.
          </p>
        </div>

        <p>
          © 2026 ShuttleMate | DIT205 Web Application
        </p>
      </footer>
    </main>
  );
}
