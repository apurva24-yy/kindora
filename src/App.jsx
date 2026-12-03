
import { useEffect, useState, useRef } from "react";
import "./App.css";
import ImpactDashboard from "./ImpactDashboard";

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:5000/api";

const API_URL = `${BASE_URL}/items`;
const AUTH_URL = `${BASE_URL}/auth`;

const categories = [
  { name: "All items", emoji: "✿" },
  { name: "Books", emoji: "📚" },
  { name: "Clothing", emoji: "👕" },
  { name: "Food", emoji: "🍎" },
  { name: "Essentials", emoji: "🧺" },
];

const categoryVisuals = {
  Books: { emoji: "📚", color: "lavender" },
  Clothing: { emoji: "👕", color: "pink" },
  Food: { emoji: "🍎", color: "peach" },
  Essentials: { emoji: "🧺", color: "sage" },
};

const emptyForm = {
  name: "",
  category: "Books",
  description: "",
  location: "",
  condition: "Good",
};

const emptyAuthForm = {
  name: "",
  email: "",
  password: "",
};

function normalizeItem(item) {
  return {
    ...item,
    id: item._id || item.id,
    name: item.title || item.name,
    status: item.status || "Available",
    ...categoryVisuals[item.category],
  };
}

function normalizeList(data) {
  return (
    Array.isArray(data) ? data : data.items || []
  ).map(normalizeItem);
}

function getId(value) {
  return typeof value === "object"
    ? value?._id || value?.id
    : value;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message || "Something went wrong. Please try again."
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

// =====================================
// REUSABLE ITEM CARD
// =====================================

function ItemCard({
  item,
  user,
  mode = "explore",
  onEdit,
  onDelete,
  onRequest,
  onAction,
  busy = false,
}) {
  const ownerId = getId(item.owner);
  const userId = getId(user);

  const isOwner =
    Boolean(userId && ownerId) &&
    String(userId) === String(ownerId);

  const available = item.status === "Available";
  const requested = item.status === "Requested";
  const claimed = item.status === "Claimed";

  return (
    <article className="item-card">
      <div className={`item-art ${item.color}`}>
        <span className="item-emoji">{item.emoji}</span>
        <span className="shared-label">Shared with ♡</span>
      </div>

      <div className="item-content">
        <div className="item-topline">
          <span className="item-category">
            {item.category}
          </span>

          <span
            className={`status-badge ${item.status.toLowerCase()}`}
          >
            {item.status}
          </span>
        </div>

        <h3>{item.name}</h3>
        <p>{item.description}</p>

        <div className="item-footer">
          <span>⌖ {item.location}</span>
          <span className="view-label">
            {item.condition || "Good"}
          </span>
        </div>

        {item.owner?.name && (
          <div className="donor-info">
            <span className="donor-avatar">
              {item.owner.name.charAt(0).toUpperCase()}
            </span>
            Shared by {item.owner.name}
          </div>
        )}

        {mode === "explore" && (
          <div className="request-actions">
            {isOwner ? (
              <span className="own-listing-label">
                ♡ Your listing
              </span>
            ) : !ownerId ? (
              <span className="own-listing-label">
                Unavailable for requests
              </span>
            ) : available ? (
              <button
                className="request-button"
                disabled={busy}
                onClick={() => onRequest(item)}
              >
                💌 Request item
              </button>
            ) : (
              <button
                className="unavailable-button"
                disabled
              >
                {claimed
                  ? "♡ Already claimed"
                  : "Request pending"}
              </button>
            )}
          </div>
        )}

        {mode === "listings" && available && (
          <div className="listing-actions">
            <button
              className="edit-button"
              disabled={busy}
              onClick={() => onEdit(item)}
            >
              ✎ Edit
            </button>

            <button
              className="delete-button"
              disabled={busy}
              onClick={() => onDelete(item)}
            >
              ♧ Delete
            </button>
          </div>
        )}

        {mode === "listings" && !available && (
          <div className="request-details">
            <strong>
              {claimed ? "Claimed by" : "Requested by"}
            </strong>

            <p>
              {item.requestedBy?.name || "Community member"}
            </p>

            {requested && (
              <small>
                Manage this request in Incoming Requests.
              </small>
            )}
          </div>
        )}

        {mode === "incoming" && (
          <>
            <div className="request-details">
              <strong>💌 Requested by</strong>

              <p>
                {item.requestedBy?.name || "Community member"}
              </p>

              <strong>Message</strong>

              <p>
                {item.requestMessage || "No message provided."}
              </p>
            </div>

            <div className="request-actions">
              <button
                className="approve-button"
                disabled={busy}
                onClick={() => onAction(item, "approve")}
              >
                ✓ Approve
              </button>

              <button
                className="reject-button"
                disabled={busy}
                onClick={() => onAction(item, "reject")}
              >
                × Reject
              </button>
            </div>
          </>
        )}

        {mode === "requests" && (
          <>
            <div className="request-details">
              <strong>
                {claimed
                  ? "💗 Your request was approved!"
                  : "💌 Waiting for donor approval"}
              </strong>

              {item.requestMessage && (
                <p>{item.requestMessage}</p>
              )}

              {item.requestedAt && (
                <small>
                  Requested on{" "}
                  {new Date(
                    item.requestedAt
                  ).toLocaleDateString()}
                </small>
              )}
            </div>

            {requested && (
              <button
                className="cancel-request-button"
                disabled={busy}
                onClick={() =>
                  onAction(item, "cancel-request")
                }
              >
                Cancel request
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}

// =====================================
// MAIN APPLICATION
// =====================================

function App() {
  const [items, setItems] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] =
    useState([]);

  const [activeCategory, setActiveCategory] =
    useState("All items");

  const [search, setSearch] = useState("");
  const [activePanel, setActivePanel] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [newItem, setNewItem] = useState(emptyForm);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [requestItem, setRequestItem] = useState(null);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");

  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [privateLoading, setPrivateLoading] =
    useState(false);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [privateError, setPrivateError] = useState("");
  const [itemError, setItemError] = useState("");

  const [user, setUser] = useState(null);

  const [token, setToken] = useState(
    () => localStorage.getItem("kindoraToken") || ""
  );

  const [authChecking, setAuthChecking] = useState(
    () => Boolean(localStorage.getItem("kindoraToken"))
  );

  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [pendingShare, setPendingShare] = useState(false);
  const [pendingRequest, setPendingRequest] =
    useState(null);

  // Refresh community impact after database updates
  const [impactVersion, setImpactVersion] = useState(0);

  const sessionRef = useRef(token);

  function showNotice(message) {
    setNotice(message);
  }

  function refreshImpact() {
    setImpactVersion(previous => previous + 1);
  }

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(
      () => setNotice(""),
      4000
    );

    return () => window.clearTimeout(timer);
  }, [notice]);

  function authHeaders(currentToken = token) {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${currentToken}`,
    };
  }

  // =====================================
  // LOAD PUBLIC LISTINGS
  // =====================================

  async function loadItems() {
    setLoading(true);

    try {
      const data = await apiRequest(API_URL);

      setItems(normalizeList(data));
      setError("");

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  }

  // =====================================
  // LOAD PRIVATE USER DATA
  // =====================================

  async function loadPrivateData(currentToken = token) {
    if (!currentToken) return;

    setPrivateLoading(true);
    setPrivateError("");

    try {
      const headers = authHeaders(currentToken);

      const [listings, requests, incoming] =
        await Promise.all([
          apiRequest(`${API_URL}/my-listings`, {
            headers,
          }),

          apiRequest(`${API_URL}/my-requests`, {
            headers,
          }),

          apiRequest(`${API_URL}/incoming-requests`, {
            headers,
          }),
        ]);

      if (sessionRef.current !== currentToken) return;

      setMyItems(normalizeList(listings));
      setMyRequests(normalizeList(requests));
      setIncomingRequests(normalizeList(incoming));

    } catch (err) {
      if (sessionRef.current !== currentToken) return;

      if (err.status === 401) {
        handleExpiredSession();
      } else {
        setPrivateError(err.message);
      }

    } finally {
      if (sessionRef.current === currentToken) {
        setPrivateLoading(false);
      }
    }
  }

  async function refreshData() {
    await Promise.all([
      loadItems(),
      loadPrivateData(),
    ]);

    refreshImpact();
  }

  useEffect(() => {
    loadItems();
  }, []);

  // =====================================
  // RESTORE SESSION
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      if (!token) {
        setAuthChecking(false);
        return;
      }

      setAuthChecking(true);

      try {
        const data = await apiRequest(`${AUTH_URL}/me`, {
          headers: authHeaders(token),
        });

        if (
          !cancelled &&
          sessionRef.current === token
        ) {
          setUser(data.user || data);
          await loadPrivateData(token);
        }

      } catch (err) {
        if (
          cancelled ||
          sessionRef.current !== token
        ) return;

        if (
          err.status === 401 ||
          err.status === 403
        ) {
          clearSession();
        } else {
          setUser(null);
          showNotice("Could not verify your session.");
        }

      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // =====================================
  // AUTHENTICATION
  // =====================================

  function openAuth(mode = "login") {
    setAuthMode(mode);
    setAuthForm(emptyAuthForm);
    setAuthError("");
    setShowAuth(true);
  }

  function closeAuth() {
    if (authLoading) return;

    setShowAuth(false);
    setPendingShare(false);
    setPendingRequest(null);
    setAuthError("");
  }

  async function handleAuth(event) {
    event.preventDefault();

    if (authLoading) return;

    setAuthLoading(true);
    setAuthError("");

    try {
      const endpoint =
        authMode === "signup" ? "register" : "login";

      const body = {
        email: authForm.email.trim(),
        password: authForm.password,
      };

      if (authMode === "signup") {
        body.name = authForm.name.trim();
      }

      const data = await apiRequest(
        `${AUTH_URL}/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      if (!data.token || !data.user) {
        throw new Error("Invalid authentication response.");
      }

      localStorage.setItem("kindoraToken", data.token);
      sessionRef.current = data.token;

      setToken(data.token);
      setUser(data.user);
      setShowAuth(false);
      setAuthForm(emptyAuthForm);

      showNotice(`Welcome, ${data.user.name}! ♡`);

      if (pendingShare) {
        setShowForm(true);
        setPendingShare(false);
      }

      if (pendingRequest) {
        if (
          String(getId(pendingRequest.owner)) !==
          String(getId(data.user))
        ) {
          setRequestItem(pendingRequest);
          setRequestMessage("");
          setRequestError("");
        } else {
          showNotice("You cannot request your own item.");
        }

        setPendingRequest(null);
      }

      await loadItems();
      refreshImpact();

    } catch (err) {
      setAuthError(err.message);

    } finally {
      setAuthLoading(false);
    }
  }

  function clearSession() {
    localStorage.removeItem("kindoraToken");

    sessionRef.current = "";

    setToken("");
    setUser(null);
    setMyItems([]);
    setMyRequests([]);
    setIncomingRequests([]);
    setPrivateLoading(false);
    setPrivateError("");
    setActivePanel("");
    setShowProfile(false);
    setShowForm(false);
    setEditingItem(null);
    setDeleteItem(null);
    setRequestItem(null);
    setPendingRequest(null);
    setPendingShare(false);
    setNewItem(emptyForm);
  }

  function handleLogout() {
    clearSession();
    loadItems();

    showNotice(
      "You've been logged out. See you soon! ♡"
    );
  }

  function handleExpiredSession() {
    clearSession();
    openAuth("login");

    setAuthError(
      "Your session expired. Please log in again."
    );
  }

  // =====================================
  // PERSONAL DASHBOARD
  // =====================================

  function openPanel(panel) {
    if (!user || !token) {
      openAuth("login");
      return;
    }

    setShowProfile(false);
    setActivePanel(panel);
    loadPrivateData();

    window.setTimeout(() => {
      document
        .getElementById("personal-panel")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }

  // =====================================
  // SHARE AND EDIT ITEMS
  // =====================================

  function openShareForm() {
    if (authChecking) {
      showNotice("Checking your session. Please wait.");
      return;
    }

    setEditingItem(null);
    setNewItem(emptyForm);
    setItemError("");

    if (!user || !token) {
      setPendingShare(true);
      openAuth("login");
      return;
    }

    setShowForm(true);
  }

  function openEditForm(item) {
    setEditingItem(item);

    setNewItem({
      name: item.name,
      category: item.category,
      description: item.description,
      location: item.location,
      condition: item.condition || "Good",
    });

    setItemError("");
    setShowForm(true);
  }

  function closeItemForm() {
    if (busy) return;

    setShowForm(false);
    setEditingItem(null);
    setNewItem(emptyForm);
    setItemError("");
  }

  async function handleSaveItem(event) {
    event.preventDefault();

    if (busy) return;

    if (!user || !token) {
      handleExpiredSession();
      return;
    }

    if (
      !newItem.name.trim() ||
      !newItem.description.trim() ||
      !newItem.location.trim()
    ) {
      setItemError(
        "Please complete all required fields."
      );

      return;
    }

    setBusy(true);
    setItemError("");

    try {
      const url = editingItem
        ? `${API_URL}/${editingItem.id}`
        : API_URL;

      const data = await apiRequest(url, {
        method: editingItem ? "PUT" : "POST",
        headers: authHeaders(),

        body: JSON.stringify({
          title: newItem.name.trim(),
          category: newItem.category,
          condition: newItem.condition,
          location: newItem.location.trim(),
          description: newItem.description.trim(),
          type: editingItem?.type || "Donate",
        }),
      });

      setShowForm(false);
      setEditingItem(null);
      setNewItem(emptyForm);
      setActiveCategory("All items");
      setSearch("");

      showNotice(data.message || "Listing saved! ♡");

      await refreshData();

    } catch (err) {
      if (err.status === 401) {
        handleExpiredSession();
      } else {
        setItemError(err.message);
      }

    } finally {
      setBusy(false);
    }
  }

  // =====================================
  // DELETE LISTING
  // =====================================

  async function handleDeleteItem() {
    if (!deleteItem || busy) return;

    setBusy(true);
    setItemError("");

    try {
      await apiRequest(
        `${API_URL}/${deleteItem.id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );

      setDeleteItem(null);

      showNotice("Your listing has been deleted.");

      await refreshData();

    } catch (err) {
      if (err.status === 401) {
        handleExpiredSession();
      } else {
        setItemError(err.message);
      }

    } finally {
      setBusy(false);
    }
  }

  // =====================================
  // REQUEST AN ITEM
  // =====================================

  function openRequestForm(item) {
    if (authChecking || busy) return;

    if (!user || !token) {
      setPendingRequest(item);
      openAuth("login");
      return;
    }

    if (
      String(getId(item.owner)) ===
      String(getId(user))
    ) {
      showNotice("You cannot request your own item.");
      return;
    }

    if (item.status !== "Available") {
      showNotice("This item is no longer available.");
      return;
    }

    setRequestItem(item);
    setRequestMessage("");
    setRequestError("");
  }

  async function handleRequest(event) {
    event.preventDefault();

    if (!requestItem || busy) return;

    setBusy(true);
    setRequestError("");

    try {
      const data = await apiRequest(
        `${API_URL}/${requestItem.id}/request`,
        {
          method: "POST",
          headers: authHeaders(),

          body: JSON.stringify({
            message: requestMessage.trim(),
          }),
        }
      );

      setRequestItem(null);
      setRequestMessage("");

      showNotice(data.message || "Request sent! 💌");

      await refreshData();

    } catch (err) {
      if (err.status === 401) {
        handleExpiredSession();
      } else {
        setRequestError(err.message);

        if (err.status === 409) {
          await loadItems();
        }
      }

    } finally {
      setBusy(false);
    }
  }

  // =====================================
  // APPROVE, REJECT OR CANCEL
  // =====================================

  async function handleRequestAction(item, action) {
    if (busy) return;

    const messages = {
      approve: "Approve this donation request?",
      reject: "Reject this donation request?",
      "cancel-request": "Cancel your donation request?",
    };

    if (!window.confirm(messages[action])) return;

    setBusy(true);
    setPrivateError("");

    try {
      const data = await apiRequest(
        `${API_URL}/${item.id}/${action}`,
        {
          method: "PUT",
          headers: authHeaders(),
        }
      );

      showNotice(data.message);

      await refreshData();

    } catch (err) {
      if (err.status === 401) {
        handleExpiredSession();
      } else {
        setPrivateError(err.message);

        if (err.status === 409) {
          await refreshData();
          showNotice(err.message);
        }
      }

    } finally {
      setBusy(false);
    }
  }

  function updateForm(field, value) {
    setNewItem(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateAuthForm(field, value) {
    setAuthForm(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  // =====================================
  // SEARCH AND FILTERING
  // =====================================

  const filteredItems = items.filter(item => {
    const matchesCategory =
      activeCategory === "All items" ||
      item.category === activeCategory;

    const searchableText =
      `${item.name} ${item.description} ${item.category} ${item.location}`;

    return (
      matchesCategory &&
      searchableText
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  });

  const panelItems =
    activePanel === "listings"
      ? myItems
      : activePanel === "requests"
      ? myRequests
      : incomingRequests;

  const panelTitles = {
    listings: "My Listings ♡",
    requests: "My Requests 💌",
    incoming: "Incoming Requests 🌷",
  };

  const panelDescriptions = {
    listings: "Manage the things you've shared.",
    requests: "Track the donations you've requested.",
    incoming: "Review requests from your community.",
  };

  return (
    <div className="app">

      {/* NAVIGATION */}

      <nav className="navbar">
        <a className="brand" href="#home">
          kindora<span>♡</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#explore">Explore</a>
          <a href="#impact">Our Impact</a>
          <a href="#about">Our purpose</a>
        </div>

        <div className="nav-auth">
          {authChecking ? (
            <span>Checking session...</span>
          ) : user ? (
            <>
              <button
                className="my-listings-button"
                disabled={busy}
                onClick={() => openPanel("listings")}
              >
                My Listings
              </button>

              <button
                className="my-listings-button"
                disabled={busy}
                onClick={() => openPanel("requests")}
              >
                My Requests
              </button>

              <button
                className="my-listings-button"
                disabled={busy}
                onClick={() => openPanel("incoming")}
              >
                Incoming

                {incomingRequests.length > 0 && (
                  <span className="request-count">
                    {incomingRequests.length}
                  </span>
                )}
              </button>

              <button
                className="profile-button"
                onClick={() => setShowProfile(true)}
              >
                <span className="user-avatar">
                  {user.name?.charAt(0).toUpperCase() || "U"}
                </span>

                Hi, {user.name?.split(" ")[0]}
              </button>

              <button
                className="logout-button"
                disabled={busy}
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="login-button"
                onClick={() => openAuth("login")}
              >
                Login
              </button>

              <button
                className="signup-button"
                onClick={() => openAuth("signup")}
              >
                Sign up
              </button>
            </>
          )}

          <button
            className="nav-button"
            disabled={busy}
            onClick={openShareForm}
          >
            + Share an item
          </button>
        </div>
      </nav>

      <main>

        {/* HERO SECTION */}

        <section className="hero" id="home">
          <div className="hero-copy">
            <span className="eyebrow">
              A LITTLE KINDNESS GOES A LONG WAY
            </span>

            <h1>
              Good things
              <br />
              find their <span>way.</span>
            </h1>

            <p className="hero-description">
              Give what you can. Find what you need.
              Let's make our communities kinder,
              one little act at a time.
            </p>

            <div className="hero-actions">
              <a
                className="primary-button"
                href="#explore"
              >
                Explore what's shared <span>↗</span>
              </a>

              <button
                className="secondary-button"
                onClick={openShareForm}
                disabled={busy}
              >
                I want to give ♡
              </button>
            </div>

            <p className="hero-note">
              ♡ Every small act makes a difference.
            </p>
          </div>

          <div
            className="hero-art"
            aria-label="Illustration celebrating community sharing"
          >
            <div className="art-circle circle-one" />
            <div className="art-circle circle-two" />

            <div className="art-note note-one">
              give ♡
            </div>

            <div className="art-note note-two">
              take what you need
            </div>

            <div className="art-main">
              <span className="art-flower">✿</span>
              <span className="art-book">📚</span>
              <span className="art-heart">♡</span>

              <div className="art-caption">
                <span>A community of caring</span>
                <strong>Made better together.</strong>
              </div>
            </div>
          </div>
        </section>

        {/* PERSONAL DASHBOARD */}

        {user && activePanel && (
          <section
            className="my-listings-section"
            id="personal-panel"
          >
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  YOUR LITTLE ACTS OF KINDNESS
                </span>

                <h2>{panelTitles[activePanel]}</h2>

                <p>{panelDescriptions[activePanel]}</p>
              </div>

              <button
                className="secondary-button"
                onClick={() => setActivePanel("")}
              >
                Close section ×
              </button>
            </div>

            <div className="dashboard-tabs">
              <button
                className={
                  activePanel === "listings" ? "active" : ""
                }
                onClick={() => openPanel("listings")}
                disabled={busy}
              >
                🎁 My Listings ({myItems.length})
              </button>

              <button
                className={
                  activePanel === "requests" ? "active" : ""
                }
                onClick={() => openPanel("requests")}
                disabled={busy}
              >
                💌 My Requests ({myRequests.length})
              </button>

              <button
                className={
                  activePanel === "incoming" ? "active" : ""
                }
                onClick={() => openPanel("incoming")}
                disabled={busy}
              >
                🌷 Incoming ({incomingRequests.length})
              </button>

              <button
                onClick={refreshData}
                disabled={busy || privateLoading}
              >
                ↻ Refresh
              </button>
            </div>

            {activePanel === "listings" && (
              <div className="personal-stats">
                {[
                  ["🎁", "Total shared", myItems.length],
                  [
                    "🌷",
                    "Available",
                    myItems.filter(
                      i => i.status === "Available"
                    ).length,
                  ],
                  [
                    "💌",
                    "Requested",
                    myItems.filter(
                      i => i.status === "Requested"
                    ).length,
                  ],
                  [
                    "💗",
                    "Claimed",
                    myItems.filter(
                      i => i.status === "Claimed"
                    ).length,
                  ],
                ].map(([emoji, label, count]) => (
                  <div
                    className="personal-stat"
                    key={label}
                  >
                    <span>{emoji}</span>
                    <strong>{count}</strong>
                    <p>{label}</p>
                  </div>
                ))}
              </div>
            )}

            {privateLoading && (
              <p>Loading your Kindora space...</p>
            )}

            {privateError && (
              <p className="error-message" role="alert">
                {privateError}
              </p>
            )}

            {!privateLoading &&
              !privateError &&
              panelItems.length === 0 && (
                <div className="empty-state">
                  <span>🌷</span>

                  <h3>Nothing here just yet</h3>

                  <p>
                    {activePanel === "listings"
                      ? "Share your first item with kindness."
                      : activePanel === "requests"
                      ? "Explore the community to request an item."
                      : "New donation requests will appear here."}
                  </p>
                </div>
              )}

            <div className="items-grid">
              {panelItems.map(item => (
                <ItemCard
                  key={item.id}
                  item={item}
                  user={user}
                  mode={activePanel}
                  busy={busy || privateLoading}
                  onEdit={openEditForm}
                  onDelete={selectedItem => {
                    setItemError("");
                    setDeleteItem(selectedItem);
                  }}
                  onAction={handleRequestAction}
                />
              ))}
            </div>
          </section>
        )}

        {/* EXPLORE SECTION */}

        <section
          className="explore-section"
          id="explore"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                THE CIRCLE OF SHARING
              </span>

              <h2>
                Something for everyone <span>♡</span>
              </h2>

              <p>
                Discover little things that could mean a lot.
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={refreshData}
              disabled={loading || busy}
            >
              ↻ Refresh listings
            </button>
          </div>

          <div className="search-box">
            <span aria-hidden="true">⌕</span>

            <input
              type="search"
              placeholder="Search books, clothes, essentials..."
              value={search}
              onChange={event =>
                setSearch(event.target.value)
              }
              aria-label="Search shared items"
            />
          </div>

          <div className="categories">
            {categories.map(category => (
              <button
                key={category.name}
                className={
                  activeCategory === category.name
                    ? "category active"
                    : "category"
                }
                onClick={() =>
                  setActiveCategory(category.name)
                }
                aria-pressed={
                  activeCategory === category.name
                }
              >
                <span>{category.emoji}</span>
                {category.name}
              </button>
            ))}
          </div>

          {loading && (
            <p>Gathering lovely listings... ♡</p>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <div className="items-grid">
            {filteredItems.map(item => (
              <ItemCard
                key={item.id}
                item={item}
                user={user}
                busy={busy || authChecking}
                onRequest={openRequestForm}
              />
            ))}
          </div>

          {!loading &&
            !error &&
            filteredItems.length === 0 && (
              <div className="empty-state">
                <span>🌷</span>

                <h3>Nothing here just yet</h3>

                <p>
                  Try another search or share something lovely.
                </p>

                <button
                  className="secondary-button"
                  onClick={() => {
                    setSearch("");
                    setActiveCategory("All items");
                  }}
                >
                  Show all items
                </button>
              </div>
            )}
        </section>

        {/* COMMUNITY IMPACT DASHBOARD */}

        <ImpactDashboard key={impactVersion} />

        {/* SHARE SECTION */}

        <section className="share-section" id="share">
          <div>
            <span className="eyebrow">
              HAVE SOMETHING TO GIVE?
            </span>

            <h2>
              One small thing.
              <br />
              A whole lot of good.
            </h2>

            <p>
              Your unused books, extra essentials, or thoughtful
              donations might be exactly what someone needs.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={openShareForm}
            disabled={busy}
          >
            Share something ♡
          </button>
        </section>

        {/* ABOUT SECTION */}

        <section className="about-section" id="about">
          <span className="eyebrow">
            WHY KINDORA?
          </span>

          <h2>
            More sharing. Less waste. <span>More heart.</span>
          </h2>

          <p>
            Kindora is a community-sharing platform built around
            the belief that useful things deserve a second life
            and everyone deserves a little help.
          </p>
        </section>
      </main>

      {/* FOOTER */}

      <footer className="footer">
        <a className="brand" href="#home">
          kindora<span>♡</span>
        </a>

        <p>Good things find their way. Made with ♡</p>

        <span>Community starts with kindness.</span>
      </footer>

      {/* NOTIFICATIONS */}

      {notice && (
        <div className="toast" role="status">
          <span>♡</span> {notice}
        </div>
      )}

      {/* LOGIN AND SIGNUP */}

      {showAuth && (
        <div className="form-overlay">
          <form
            className="share-form auth-form"
            onSubmit={handleAuth}
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-heading"
          >
            <button
              type="button"
              className="close-form"
              onClick={closeAuth}
              disabled={authLoading}
              aria-label="Close authentication form"
            >
              ×
            </button>

            <div className="auth-icon">♡</div>

            <span className="eyebrow">
              A COMMUNITY OF KINDNESS
            </span>

            <h2 id="auth-heading">
              {authMode === "signup"
                ? "Join our little community"
                : "Welcome back!"}
            </h2>

            <p>
              Good things begin with a little kindness. ♡
            </p>

            {authMode === "signup" && (
              <>
                <label htmlFor="auth-name">
                  Full name
                </label>

                <input
                  id="auth-name"
                  required
                  autoComplete="name"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={e =>
                    updateAuthForm("name", e.target.value)
                  }
                />
              </>
            )}

            <label htmlFor="auth-email">
              Email address
            </label>

            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={authForm.email}
              onChange={e =>
                updateAuthForm("email", e.target.value)
              }
            />

            <label htmlFor="auth-password">
              Password
            </label>

            <input
              id="auth-password"
              type="password"
              required
              minLength={authMode === "signup" ? 6 : 1}
              autoComplete={
                authMode === "signup"
                  ? "new-password"
                  : "current-password"
              }
              value={authForm.password}
              onChange={e =>
                updateAuthForm("password", e.target.value)
              }
              placeholder="Enter your password"
            />

            {authError && (
              <p className="error-message" role="alert">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={authLoading}
            >
              {authLoading
                ? "Please wait..."
                : authMode === "signup"
                ? "Create my account ♡"
                : "Log in ♡"}
            </button>

            <div className="auth-switch">
              {authMode === "signup"
                ? "Already a member?"
                : "New to Kindora?"}

              <button
                type="button"
                disabled={authLoading}
                onClick={() => {
                  setAuthMode(
                    authMode === "signup"
                      ? "login"
                      : "signup"
                  );

                  setAuthError("");
                  setAuthForm(emptyAuthForm);
                }}
              >
                {authMode === "signup"
                  ? "Log in"
                  : "Create an account"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* USER PROFILE */}

      {showProfile && user && (
        <div className="form-overlay">
          <div
            className="share-form profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-heading"
          >
            <button
              className="close-form"
              onClick={() => setShowProfile(false)}
              aria-label="Close profile"
            >
              ×
            </button>

            <div className="large-avatar">
              {user.name?.charAt(0).toUpperCase() || "U"}
            </div>

            <span className="eyebrow">
              YOUR KINDORA SPACE
            </span>

            <h2 id="profile-heading">{user.name}</h2>

            <p>{user.email}</p>

            <div className="profile-member">
              🌷 Kindora community member
            </div>

            <div className="profile-listing-count">
              <strong>
                {privateLoading || privateError
                  ? "—"
                  : myItems.length}
              </strong>

              <span>Items shared with kindness</span>
            </div>

            <button
              className="primary-button"
              onClick={() => openPanel("listings")}
            >
              My Listings ♡
            </button>

            <button
              className="secondary-button"
              onClick={() => openPanel("requests")}
            >
              My Requests 💌
            </button>

            <button
              className="secondary-button"
              onClick={() => openPanel("incoming")}
            >
              Incoming Requests 🌷
            </button>

            <button
              className="secondary-button"
              disabled={busy}
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      )}

      {/* SHARE AND EDIT FORM */}

      {showForm && (
        <div className="form-overlay">
          <form
            className="share-form"
            onSubmit={handleSaveItem}
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-heading"
          >
            <button
              type="button"
              className="close-form"
              disabled={busy}
              onClick={closeItemForm}
              aria-label="Close form"
            >
              ×
            </button>

            <span className="eyebrow">
              A LITTLE ACT OF KINDNESS
            </span>

            <h2 id="share-heading">
              {editingItem
                ? "Edit your lovely listing ♡"
                : "Share something lovely ♡"}
            </h2>

            <p>
              Someone in your community might need it.
            </p>

            <label htmlFor="item-name">
              Item name
            </label>

            <input
              id="item-name"
              required
              maxLength={80}
              value={newItem.name}
              onChange={e =>
                updateForm("name", e.target.value)
              }
              placeholder="e.g. Story books"
            />

            <label htmlFor="item-category">
              Category
            </label>

            <select
              id="item-category"
              value={newItem.category}
              onChange={e =>
                updateForm("category", e.target.value)
              }
            >
              <option>Books</option>
              <option>Clothing</option>
              <option>Food</option>
              <option>Essentials</option>
            </select>

            <label htmlFor="item-condition">
              Condition
            </label>

            <select
              id="item-condition"
              value={newItem.condition}
              onChange={e =>
                updateForm("condition", e.target.value)
              }
            >
              <option>New</option>
              <option>Like New</option>
              <option>Good</option>
              <option>Fair</option>
            </select>

            <label htmlFor="item-description">
              Description
            </label>

            <textarea
              id="item-description"
              required
              maxLength={300}
              rows={3}
              value={newItem.description}
              onChange={e =>
                updateForm("description", e.target.value)
              }
              placeholder="Tell us a little about the item..."
            />

            <label htmlFor="item-location">
              Location
            </label>

            <input
              id="item-location"
              required
              maxLength={100}
              value={newItem.location}
              onChange={e =>
                updateForm("location", e.target.value)
              }
              placeholder="e.g. Near campus"
            />

            {itemError && (
              <p className="error-message" role="alert">
                {itemError}
              </p>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={busy}
            >
              {busy
                ? "Saving..."
                : editingItem
                ? "Save changes ♡"
                : "Share with kindness ♡"}
            </button>
          </form>
        </div>
      )}

      {/* REQUEST ITEM POPUP */}

      {requestItem && (
        <div className="form-overlay">
          <form
            className="share-form request-modal"
            onSubmit={handleRequest}
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-heading"
          >
            <button
              type="button"
              className="close-form"
              disabled={busy}
              onClick={() => setRequestItem(null)}
              aria-label="Close request form"
            >
              ×
            </button>

            <div className="auth-icon">💌</div>

            <span className="eyebrow">
              KINDNESS COMES FULL CIRCLE
            </span>

            <h2 id="request-heading">
              Request this item ♡
            </h2>

            <div className="request-preview">
              <span>{requestItem.emoji}</span>

              <div>
                <strong>{requestItem.name}</strong>
                <p>{requestItem.location}</p>
              </div>
            </div>

            <p>
              Send a little message to the donor.
              They'll review your request.
            </p>

            <label htmlFor="request-message">
              Your message (optional)
            </label>

            <textarea
              id="request-message"
              rows={4}
              maxLength={500}
              value={requestMessage}
              onChange={e =>
                setRequestMessage(e.target.value)
              }
              placeholder="Tell the donor why this item would be useful..."
            />

            <small className="character-count">
              {requestMessage.length}/500
            </small>

            {requestError && (
              <p className="error-message" role="alert">
                {requestError}
              </p>
            )}

            <button
              className="primary-button"
              type="submit"
              disabled={busy}
            >
              {busy ? "Sending..." : "Send request 💌"}
            </button>
          </form>
        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteItem && (
        <div className="form-overlay">
          <div
            className="share-form delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-heading"
          >
            <div className="delete-icon">♡</div>

            <h2 id="delete-heading">
              Remove this listing?
            </h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteItem.name}</strong>?
            </p>

            <p>This action cannot be undone.</p>

            {itemError && (
              <p className="error-message" role="alert">
                {itemError}
              </p>
            )}

            <div className="delete-confirm-actions">
              <button
                className="secondary-button"
                disabled={busy}
                onClick={() => {
                  setDeleteItem(null);
                  setItemError("");
                }}
              >
                Keep listing
              </button>

              <button
                className="confirm-delete-button"
                disabled={busy}
                onClick={handleDeleteItem}
              >
                {busy ? "Deleting..." : "Yes, delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
