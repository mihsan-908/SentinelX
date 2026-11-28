/**
 * SentinelX WebSocket Client
 * Real-time event subscription and live connection monitoring.
 */
class WebSocketService {
  constructor() {
    this.ws = null;
    this.listeners = new Map();
    this.isConnected = false;
    this.reconnectTimer = null;
    this.pingInterval = null;
  }

  connect() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const url = `${protocol}//${host}/ws`;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.isConnected = true;
        this.updateStatus(true);
        this.trigger("connection_change", { connected: true });
        this.pingInterval = setInterval(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send("ping");
          }
        }, 15000);
      };

      this.ws.onmessage = (event) => {
        if (event.data === "pong") return;
        try {
          const payload = JSON.parse(event.data);
          const { event_type, data } = payload;
          this.trigger(event_type, data);
          this.trigger("*", payload);
        } catch (e) {
          console.warn("WebSocket parse error:", e);
        }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.updateStatus(false);
        this.trigger("connection_change", { connected: false });
        clearInterval(this.pingInterval);
        this.scheduleReconnect();
      };

      this.ws.onerror = (err) => {
        console.warn("WebSocket encounter:", err);
      };
    } catch (e) {
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 3000);
  }

  on(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType).push(callback);
  }

  trigger(eventType, data) {
    const callbacks = this.listeners.get(eventType) || [];
    callbacks.forEach(cb => {
      try { cb(data); } catch (e) { console.error(e); }
    });
  }

  updateStatus(connected) {
    const dot = document.getElementById("ws-status-dot");
    const ring = document.getElementById("ws-status-ring");
    const text = document.getElementById("ws-status-text");
    if (dot) {
      if (connected) {
        dot.classList.add("connected");
        if (ring) ring.style.display = "block";
      } else {
        dot.classList.remove("connected");
        if (ring) ring.style.display = "none";
      }
    }
    if (text) {
      text.textContent = connected ? "Live Gateway Active" : "Reconnecting...";
    }
  }
}

export const wsService = new WebSocketService();
