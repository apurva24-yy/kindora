
import { useEffect, useState } from "react";
import "./ImpactDashboard.css";

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:5000/api";

const categoryIcons = {
  Books: "📚",
  Clothing: "👕",
  Food: "🍎",
  Essentials: "🧺",
};

const categoryColors = {
  Books: "#b9a0d5",
  Clothing: "#e5a5bc",
  Food: "#e8bd91",
  Essentials: "#a5c4a2",
};

export default function ImpactDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadImpact = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${BASE_URL}/impact`);

      if (!response.ok) {
        throw new Error("Unable to load impact statistics.");
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImpact();
  }, []);

  const cards = stats
    ? [
        {
          icon: "🎁",
          value: stats.totalItems,
          label: "Items shared",
          color: "lavender",
        },
        {
          icon: "💗",
          value: stats.claimedItems,
          label: "Approved requests",
          color: "pink",
        },
        {
          icon: "🌷",
          value: stats.totalMembers,
          label: "Community members",
          color: "green",
        },
        {
          icon: "💌",
          value: stats.pendingRequests,
          label: "Pending requests",
          color: "peach",
        },
        {
          icon: "✨",
          value: stats.availableItems,
          label: "Available items",
          color: "cream",
        },
      ]
    : [];

  const maxCategory = Math.max(
    1,
    ...(stats?.categories || []).map(
      (category) => category.total
    )
  );

  const maxMonthly = Math.max(
    1,
    ...(stats?.monthlyActivity || []).map(
      (month) => month.total
    )
  );

  return (
    <section className="impact-section" id="impact">
      <div className="impact-container">
        <div className="impact-heading">
          <span className="impact-eyebrow">
            OUR COMMUNITY IMPACT
          </span>

          <h2>Little acts. Big impact. ♡</h2>

          <p>
            Every shared item creates a new opportunity
            for kindness, connection and community.
          </p>

          <button
            className="impact-refresh"
            onClick={loadImpact}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh statistics"}
          </button>
        </div>

        {loading && (
          <div className="impact-message">
            Gathering our community's little acts of kindness...
          </div>
        )}

        {error && (
          <div className="impact-message impact-error">
            <p>{error}</p>
            <button onClick={loadImpact}>Try again</button>
          </div>
        )}

        {!loading && !error && stats && (
          <>
            <div className="impact-stats-grid">
              {cards.map((card) => (
                <div
                  key={card.label}
                  className={`impact-stat-card ${card.color}`}
                >
                  <span className="impact-stat-icon">
                    {card.icon}
                  </span>

                  <h3>{card.value}</h3>
                  <p>{card.label}</p>
                </div>
              ))}
            </div>

            <div className="impact-charts-grid">
              <div className="impact-chart-card">
                <h3>Kindness in action</h3>

                <p className="impact-chart-subtitle">
                  Listings with approved requests
                </p>

                <div
                  className="impact-ring"
                  style={{
                    background: `conic-gradient(
                      #b9a0d5 ${stats.approvalRate}%,
                      #f0e8f5 0
                    )`,
                  }}
                >
                  <div className="impact-ring-inner">
                    <strong>{stats.approvalRate}%</strong>
                    <span>Approved</span>
                  </div>
                </div>

                <p className="impact-ring-description">
                  {stats.claimedItems} out of{" "}
                  {stats.totalItems} listings have
                  approved requests.
                </p>
              </div>

              <div className="impact-chart-card">
                <h3>Sharing by category</h3>

                <p className="impact-chart-subtitle">
                  What our community is sharing
                </p>

                <div className="impact-category-list">
                  {stats.categories.map((category) => (
                    <div
                      className="impact-category"
                      key={category.category}
                    >
                      <div className="impact-category-label">
                        <span>
                          {categoryIcons[category.category]}{" "}
                          {category.category}
                        </span>
                        <strong>{category.total}</strong>
                      </div>

                      <div className="impact-bar-track">
                        <div
                          className="impact-bar-fill"
                          style={{
                            width: `${
                              (category.total / maxCategory) *
                              100
                            }%`,
                            background:
                              categoryColors[category.category],
                          }}
                        />
                      </div>

                      <small>
                        {category.claimed} approved
                      </small>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="impact-chart-card impact-monthly">
              <h3>Our growing community</h3>

              <p className="impact-chart-subtitle">
                Monthly sharing activity over the last 180 days
              </p>

              {stats.monthlyActivity.length === 0 ? (
                <p className="impact-message">
                  Our sharing journey is just beginning!
                </p>
              ) : (
                <div className="impact-monthly-chart">
                  {stats.monthlyActivity.map((entry) => (
                    <div
                      className="impact-month-column"
                      key={`${entry.year}-${entry.month}`}
                    >
                      <strong>{entry.total}</strong>

                      <div className="impact-month-track">
                        <div
                          className="impact-month-bar"
                          style={{
                            height: `${
                              (entry.total / maxMonthly) *
                              100
                            }%`,
                          }}
                        />
                      </div>

                      <span>
                        {new Date(
                          entry.year,
                          entry.month - 1,
                          1
                        ).toLocaleString("en", {
                          month: "short",
                        })}
                      </span>

                      <small>{entry.year}</small>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="impact-bottom-note">
              <span>🌱</span>

              <h3>Kindness grows when we share.</h3>

              <p>
                Something you no longer need could be
                something someone else has been hoping for.
              </p>

              <a href="#explore">Explore community listings</a>
            </div>

            <p className="impact-data-note">
              Statistics reflect current database records.
              Approved requests do not indicate confirmed
              physical delivery.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
