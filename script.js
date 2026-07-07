(() => {
    "use strict";

    // Client-side execution configuration variables targeting regional relative path vectors
    const GATEWAY_URL = "/api/vouch";

    const VALIDATION_LIMITS = Object.freeze({
        usernameMin: 4,
        usernameMax: 32,
        usernamePattern: /^[A-Za-z0-9_]+$/,
        reviewMin: 10,
        reviewMax: 500
    });

    const STATE = {
        isSubmitting: false,
        toastTimer: null,
        isReducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches
    };

    const DOM = {
        form: document.getElementById("vouchForm"),
        username: document.getElementById("username"),
        review: document.getElementById("review"),
        submitBtn: document.getElementById("submitBtn"),
        btnText: document.querySelector("#submitBtn .btn-text"),
        btnLoader: document.querySelector("#submitBtn .btn-loader"),
        toast: document.getElementById("toast")
    };

    const displayToast = (msg, type = "info") => {
        if (!DOM.toast) return;
        if (STATE.toastTimer) window.clearTimeout(STATE.toastTimer);

        DOM.toast.className = "toast";
        DOM.toast.removeAttribute("aria-hidden");
        
        const semanticStyles = {
            success: { border: "1px solid #D4AF37", icon: "fa-circle-check", color: "#D4AF37" },
            error: { border: "1px solid #FF4A4A", icon: "fa-circle-exclamation", color: "#FF4A4A" },
            warning: { border: "1px solid #FFAA00", icon: "fa-triangle-exclamation", color: "#FFAA00" }
        }[type] || { border: "1px solid #00AAFF", icon: "fa-circle-info", color: "#00AAFF" };

        Object.assign(DOM.toast.style, {
            display: "flex", alignItems: "center", gap: "0.75rem",
            background: "rgba(11, 11, 17, 0.92)", backdropFilter: "blur(16px)",
            padding: "1.1rem 1.85rem", borderRadius: "14px", color: "#FFFFFF",
            boxShadow: "0 24px 48px rgba(0, 0, 0, 0.65)", border: semanticStyles.border,
            position: "fixed", bottom: "2.5rem", right: "50%",
            transform: "translateX(50%)", zIndex: "999999", opacity: "0",
            transition: "all 0.4s ease"
        });

        if (window.innerWidth >= 768) {
            Object.assign(DOM.toast.style, { right: "2.5rem", transform: "none" });
        }

        DOM.toast.innerHTML = `<i class="fa-solid ${semanticStyles.icon}" style="color: ${semanticStyles.color};"></i><span>${msg}</span>`;
        DOM.toast.classList.remove("hidden");

        window.requestAnimationFrame(() => { DOM.toast.style.opacity = "1"; });

        STATE.toastTimer = window.setTimeout(() => {
            DOM.toast.style.opacity = "0";
            DOM.toast.addEventListener("transitionend", function hide() {
                DOM.toast.classList.add("hidden");
                DOM.toast.removeEventListener("transitionend", hide);
            });
        }, 4000);
    };

    const cleanUsername = (val) => val.replace(/\s+/g, "").replace(/^@+/, "");

    const validateForm = (user, rev) => {
        if (!user || user.length < VALIDATION_LIMITS.usernameMin || user.length > VALIDATION_LIMITS.usernameMax) {
            displayToast(`Username must be between ${VALIDATION_LIMITS.usernameMin}-${VALIDATION_LIMITS.usernameMax} characters.`, "warning");
            return false;
        }
        if (!VALIDATION_LIMITS.usernamePattern.test(user)) {
            displayToast("Username must consist of alphanumerics and underscores only.", "warning");
            return false;
        }
        if (!rev || rev.length < VALIDATION_LIMITS.reviewMin || rev.length > VALIDATION_LIMITS.reviewMax) {
            displayToast(`Review must be between ${VALIDATION_LIMITS.reviewMin}-${VALIDATION_LIMITS.reviewMax} characters.`, "warning");
            return false;
        }
        return true;
    };

    DOM.username.addEventListener("input", (e) => {
        const start = e.target.selectionStart;
        e.target.value = cleanUsername(e.target.value);
        e.target.setSelectionRange(start, start);
    });

    DOM.form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (STATE.isSubmitting) return;

        const userVal = cleanUsername(DOM.username.value);
        const revVal = DOM.review.value.trim();

        if (!validateForm(userVal, revVal)) return;

        STATE.isSubmitting = true;
        DOM.submitBtn.disabled = true;
        DOM.btnText.textContent = "Processing...";
        DOM.btnLoader.classList.remove("hidden");

        try {
            const response = await fetch(GATEWAY_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: userVal, review: revVal })
            });

            const result = await response.json();

            if (response.ok && result.success) {
                displayToast("Vouch transmitted securely to channel ledger.", "success");
                DOM.form.reset();
            } else {
                displayToast(result.error || "Upstream server declined validation.", "error");
            }
        } catch (err) {
            displayToast("Transmission failed. Retrying dynamically initialization...", "error");
        } finally {
            STATE.isSubmitting = false;
            DOM.submitBtn.disabled = false;
            DOM.btnText.textContent = "Submit Vouch";
            DOM.btnLoader.classList.add("hidden");
        }
    });

    // Ripple Dynamics Injection Engine
    DOM.submitBtn.addEventListener("click", (e) => {
        if (STATE.isReducedMotion) return;
        const wave = document.createElement("span");
        const size = Math.max(DOM.submitBtn.clientWidth, DOM.submitBtn.clientHeight);
        const rect = DOM.submitBtn.getBoundingClientRect();
        
        Object.assign(wave.style, {
            position: "absolute", width: `${size}px`, height: `${size}px`,
            left: `${e.clientX - rect.left - size/2}px`, top: `${e.clientY - rect.top - size/2}px`,
            borderRadius: "50%", background: "rgba(255,255,255,0.3)",
            transform: "scale(0)", animation: "ripple 0.5s linear", pointerEvents: "none"
        });

        if (!document.getElementById("r-style")) {
            const s = document.createElement("style");
            s.id = "r-style"; s.textContent = `@keyframes ripple { to { transform: scale(3); opacity: 0; } }`;
            document.head.appendChild(s);
        }
        DOM.submitBtn.appendChild(wave);
        wave.addEventListener("animationend", () => wave.remove());
    });
})();
