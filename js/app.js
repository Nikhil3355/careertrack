/* ==========================================
   CAREERTRACK - MAIN APPLICATION
========================================== */

const App = {

    applications: [],
    editingId: null,
    settings: {},

    /* ======================================
       INITIALIZATION
    ====================================== */

    async init() {
        this.loadSettings();
        this.bindEvents();
        this.setDefaultDate();
        await this.loadApplications();
        this.render();
    },


    /* ======================================
       EVENT LISTENERS
    ====================================== */

    bindEvents() {

        // Navigation
        document.querySelectorAll(".nav-link, [data-page]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    this.navigate(button.dataset.page);
                });
            });

        // Add application
        document.getElementById("add-application-btn")
            .addEventListener("click", () => {
                this.openModal();
            });

        // Close modal
        document.getElementById("close-modal")
            .addEventListener("click", () => this.closeModal());

        document.getElementById("cancel-modal")
            .addEventListener("click", () => this.closeModal());

        // Form submission
        document.getElementById("application-form")
            .addEventListener("submit", event => {
                event.preventDefault();
                this.saveApplication();
            });

        // Search
        document.getElementById("application-search")
            .addEventListener("input", () => this.renderApplications());

        // Status filter
        document.getElementById("status-filter")
            .addEventListener("change", () => this.renderApplications());

        // Close modal by clicking outside
        document.getElementById("application-modal")
            .addEventListener("click", event => {
                if (event.target.id === "application-modal") {
                    this.closeModal();
                }
            });

        // Table actions
        document.getElementById("applications-table")
            .addEventListener("click", event => {
                const button = event.target.closest("[data-action]");
                if (!button) return;

                const id = button.dataset.id;

                if (button.dataset.action === "edit") {
                    this.editApplication(id);
                }

                if (button.dataset.action === "delete") {
                    this.deleteApplication(id);
                }
            });

        // Interview card actions
        document.getElementById("interviews-list")
            .addEventListener("click", event => {
                const button = event.target.closest("[data-action='edit']");
                if (!button) return;
                this.editApplication(button.dataset.id);
            });

        // Dashboard View All
        document.querySelectorAll(".text-button").forEach(button => {
            button.addEventListener("click", () => {
                this.navigate(button.dataset.page);
            });
        });

        // Escape key closes modal
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                this.closeModal();
                this.closeSettingsModal();
            }
        });

        document.getElementById("open-settings-btn")
            .addEventListener("click", () => this.openSettingsModal());

        document.getElementById("close-settings-modal")
            .addEventListener("click", () => this.closeSettingsModal());

        document.getElementById("cancel-settings-modal")
            .addEventListener("click", () => this.closeSettingsModal());

        document.getElementById("settings-modal")
            .addEventListener("click", event => {
                if (event.target.id === "settings-modal") {
                    this.closeSettingsModal();
                }
            });

        document.getElementById("settings-form")
            .addEventListener("submit", event => {
                event.preventDefault();
                this.saveSettings();
            });
    },


    /* ======================================
       NAVIGATION
    ====================================== */

    navigate(page) {

        const validPages = [
            "dashboard",
            "applications",
            "interviews",
            "followups"
        ];

        if (!validPages.includes(page)) return;

        document.querySelectorAll(".page").forEach(section => {
            section.classList.remove("active");
        });

        document.getElementById(`${page}-page`)
            .classList.add("active");

        document.querySelectorAll(".nav-link").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === page
            );
        });

        const titles = {
            dashboard: "Dashboard",
            applications: "Applications",
            interviews: "Interviews",
            followups: "Follow-ups"
        };

        const subtitles = {
            dashboard: "Track your job search progress.",
            applications: "Manage your job applications.",
            interviews: "Manage your interview schedule.",
            followups: "Stay connected with recruiters."
        };

        document.getElementById("page-title").textContent =
            titles[page];

        document.getElementById("page-subtitle").textContent =
            subtitles[page];

        // Close mobile navigation after selection
        this.closeMobileNav();
    },


    closeMobileNav() {
        // Reserved for mobile navigation enhancements.
    },


    /* ======================================
       DATE DEFAULT
    ====================================== */

    setDefaultDate() {

        const today = new Date();

        const localDate = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");

        document.getElementById("applied-date").value = localDate;
    },


    /* ======================================
       DATA STORAGE
    ====================================== */

    async loadApplications() {

        try {

            if (CONFIG.API_URL) {

                const data = await API.getApplications();

                this.applications = Array.isArray(data)
                    ? data
                    : [];

            } else {

                // Temporary local storage until Google Sheets is connected.
                const saved = localStorage.getItem("careertrack_applications");

                this.applications = saved
                    ? JSON.parse(saved)
                    : [];

            }

        } catch (error) {

            console.error("Loading error:", error);

            this.notify(
                "Unable to load applications: " + error.message,
                true
            );

            this.applications = [];
        }
    },


    saveLocalData() {

        localStorage.setItem(
            "careertrack_applications",
            JSON.stringify(this.applications)
        );
    },


    async persistApplication(application, isNew) {

        if (CONFIG.API_URL) {

            if (isNew) {
                await API.addApplication(application);
            } else {
                await API.updateApplication(application);
            }

        } else {

            this.saveLocalData();

        }
    },

    /* ======================================
       SETTINGS (LOCAL STORAGE)
    ====================================== */

    loadSettings() {
        try {
            const saved = localStorage.getItem("careertrack_settings");
            this.settings = saved ? JSON.parse(saved) : {};
        } catch {
            this.settings = {};
        }
    },


    openSettingsModal() {
        document.getElementById("gemini-api-key").value =
            this.settings.geminiApiKey || "";

        document.getElementById("gemini-model").value =
            this.settings.geminiModel || "gemini-2.5-flash";

        document.getElementById("default-applied-email").value =
            this.settings.defaultAppliedEmail || "nikhils3355@gmail.com";

        document.getElementById("resume-link").value =
            this.settings.resumeLink || "";

        document.getElementById("candidate-profile").value =
            this.settings.candidateProfile || "";

        document.getElementById("settings-modal")
            .classList.add("active");
    },


    closeSettingsModal() {
        document.getElementById("settings-modal")
            .classList.remove("active");
    },


    saveSettings() {
        this.settings = {
            geminiApiKey: this.value("gemini-api-key"),
            geminiModel: this.value("gemini-model") || "gemini-2.5-flash",
            defaultAppliedEmail: this.value("default-applied-email"),
            resumeLink: this.value("resume-link"),
            candidateProfile: this.value("candidate-profile")
        };

        localStorage.setItem(
            "careertrack_settings",
            JSON.stringify(this.settings)
        );

        this.closeSettingsModal();
        this.notify("Settings saved locally!");
    },


    /* ======================================
       OPEN APPLICATION MODAL
    ====================================== */

    openModal() {

        this.editingId = null;

        document.getElementById("application-form").reset();

        document.getElementById("application-id").value = "";

        document.getElementById("modal-title").textContent =
            "Add Application";

        document.getElementById("save-application").textContent =
            "Save Application";

        this.setDefaultDate();

        document.getElementById("application-modal")
            .classList.add("active");
    },


    closeModal() {

        document.getElementById("application-modal")
            .classList.remove("active");

    },


    /* ======================================
       SAVE APPLICATION
    ====================================== */

    async saveApplication() {

        const id = document.getElementById("application-id").value;

        const application = {

            id: id || this.generateId(),

            company: this.value("company"),
            position: this.value("position"),

            jobUrl: this.value("job-url"),
            source: this.value("source"),
            status: this.value("status"),
            appliedEmail: this.value("applied-email"),

            appliedDate: this.value("applied-date"),
            followupDate: this.value("followup-date"),
            interviewDate: this.value("interview-date"),

            currentCTC: this.value("current-ctc"),
            expectedCTC: this.value("expected-ctc"),
            offeredCTC: this.value("offered-ctc"),

            recruiter: this.value("recruiter"),
            recruiterEmail: this.value("recruiter-email"),
            recruiterPhone: this.value("recruiter-phone"),

            notes: this.value("notes"),

            updatedAt: new Date().toISOString()
        };

        if (!application.company || !application.position) {
            this.notify("Please enter company and position.", true);
            return;
        }

        const isNew = !id;

        try {

            if (isNew) {

                application.createdAt = new Date().toISOString();

                this.applications.unshift(application);

            } else {

                const index = this.applications.findIndex(
                    item => String(item.id) === String(id)
                );

                if (index === -1) {
                    this.notify("Application not found.", true);
                    return;
                }

                this.applications[index] = application;
            }

            await this.persistApplication(application, isNew);

            this.closeModal();
            this.render();

            this.notify(
                isNew
                    ? "Application added successfully!"
                    : "Application updated successfully!"
            );

        } catch (error) {

            console.error(error);

            await this.loadApplications();

            this.render();

            this.notify(
                "Unable to save application: " + error.message,
                true
            );
        }
    },


    /* ======================================
       EDIT APPLICATION
    ====================================== */

    editApplication(id) {

        const application = this.applications.find(
            item => String(item.id) === String(id)
        );

        if (!application) return;

        this.editingId = id;

        document.getElementById("application-id").value =
            application.id;

        const fields = {
            company: application.company,
            position: application.position,
            "job-url": application.jobUrl,
            source: application.source,
            status: application.status,
            "applied-email": application.appliedEmail,
            "applied-date": this.toDateInput(application.appliedDate),
            "followup-date": this.toDateInput(application.followupDate),
            "interview-date": this.toDateTimeInput(application.interviewDate),
            "current-ctc": application.currentCTC,
            "expected-ctc": application.expectedCTC,
            "offered-ctc": application.offeredCTC,
            recruiter: application.recruiter,
            "recruiter-email": application.recruiterEmail,
            "recruiter-phone": application.recruiterPhone,
            notes: application.notes
        };

        Object.entries(fields).forEach(([field, value]) => {

            const element = document.getElementById(field);

            if (element) {
                element.value = value || "";
            }

        });

        document.getElementById("modal-title").textContent =
            "Edit Application";

        document.getElementById("save-application").textContent =
            "Update Application";

        document.getElementById("application-modal")
            .classList.add("active");
    },


    /* ======================================
       DELETE APPLICATION
    ====================================== */

    async deleteApplication(id) {

        const confirmed = confirm(
            "Are you sure you want to delete this application?"
        );

        if (!confirmed) return;

        const previous = [...this.applications];

        this.applications = this.applications.filter(
            item => String(item.id) !== String(id)
        );

        try {

            if (CONFIG.API_URL) {

                await API.deleteApplication(id);

            } else {

                this.saveLocalData();

            }

            this.render();

            this.notify("Application deleted successfully.");

        } catch (error) {

            this.applications = previous;

            this.render();

            this.notify(
                "Unable to delete application: " + error.message,
                true
            );
        }
    },


    /* ======================================
       DASHBOARD
    ====================================== */

    renderDashboard() {

        const total = this.applications.length;

        const inProgress = this.applications.filter(item =>
            ["Applied", "Screening", "Awaiting Schedule", "Interview"]
                .includes(item.status)
        ).length;

        const interviews = this.applications.filter(item =>
            item.status === "Interview"
        ).length;

        const offers = this.applications.filter(item =>
            item.status === "Offer"
        ).length;

        document.getElementById("total-applications").textContent =
            total;

        document.getElementById("in-progress").textContent =
            inProgress;

        document.getElementById("total-interviews").textContent =
            interviews;

        document.getElementById("total-offers").textContent =
            offers;


        // Recent applications
        const recent = [...this.applications]
            .sort((a, b) =>
                (b.createdAt || "").localeCompare(a.createdAt || "")
            )
            .slice(0, 5);

        const recentContainer =
            document.getElementById("recent-applications");

        if (!recent.length) {

            recentContainer.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">
                        No applications added yet.
                    </td>
                </tr>
            `;

        } else {

            recentContainer.innerHTML = recent.map(item => `

                <tr>
                    <td>${this.escape(item.company)}</td>

                    <td>${this.escape(item.position)}</td>

                    <td>${this.formatDate(item.appliedDate)}</td>

                    <td>${this.statusBadge(item.status)}</td>
                </tr>

            `).join("");

        }

        this.renderDashboardFollowups();
    },


    /* ======================================
       APPLICATION TABLE
    ====================================== */

    renderApplications() {

        const search = this.value("application-search").toLowerCase();

        const status = this.value("status-filter");

        const filtered = this.applications.filter(item => {

            const matchesSearch =
                (item.company || "").toLowerCase().includes(search) ||
                (item.position || "").toLowerCase().includes(search);

            const matchesStatus =
                !status || item.status === status;

            return matchesSearch && matchesStatus;

        });

        const container =
            document.getElementById("applications-table");

        if (!filtered.length) {

            container.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        No applications found.
                    </td>
                </tr>
            `;

            return;
        }

        container.innerHTML = filtered.map(item => `

            <tr>

                <td>${this.escape(item.company)}</td>

                <td>${this.escape(item.position)}</td>

                <td>${this.formatDate(item.appliedDate)}</td>

                <td>${this.escape(item.appliedEmail || "-")}</td>

                <td>${this.statusBadge(item.status)}</td>

                <td>${item.expectedCTC
                ? this.escape(item.expectedCTC) + " LPA"
                : "-"
            }</td>

                <td>

                    <button
                        class="action-button"
                        data-action="edit"
                        data-id="${this.escape(item.id)}">
                        Edit
                    </button>

                    <button
                        class="action-button delete-button"
                        data-action="delete"
                        data-id="${this.escape(item.id)}">
                        Delete
                    </button>

                </td>

            </tr>

        `).join("");
    },


    /* ======================================
       INTERVIEWS
    ====================================== */

    renderInterviews() {

        const container = document.getElementById("interviews-list");
        const now = Date.now();

        const timeOf = item => {
            if (!item.interviewDate) return null;
            const time = new Date(item.interviewDate).getTime();
            return isNaN(time) ? null : time;
        };

        const active = this.applications.filter(item =>
            ["Interview", "Awaiting Schedule"].includes(item.status)
        );

        // Waiting for a date to be fixed
        const awaiting = active.filter(item =>
            item.status === "Awaiting Schedule" || timeOf(item) === null
        );

        // Interview with a future date, earliest first
        const upcoming = active
            .filter(item =>
                item.status === "Interview" &&
                timeOf(item) !== null &&
                timeOf(item) >= now
            )
            .sort((a, b) => timeOf(a) - timeOf(b));

        // Interview date has passed, so status probably needs updating
        const past = active
            .filter(item =>
                item.status === "Interview" &&
                timeOf(item) !== null &&
                timeOf(item) < now
            )
            .sort((a, b) => timeOf(b) - timeOf(a));

        if (!upcoming.length && !awaiting.length && !past.length) {
            container.innerHTML = `
                <p class="empty-state">
                    No interviews scheduled.
                </p>
            `;
            return;
        }

        const group = (title, items) => items.length
            ? `
                <div class="interview-group">
                    <h3 class="group-title">
                        ${title}
                        <span class="group-count">${items.length}</span>
                    </h3>
                    ${items.map(item => this.interviewCard(item)).join("")}
                </div>
            `
            : "";

        container.innerHTML =
            group("Upcoming Interviews", upcoming) +
            group("Awaiting Scheduling", awaiting) +
            group("Past Interviews - update status", past);
    },


    interviewCard(item) {

        const hasDate = item.interviewDate &&
            !isNaN(new Date(item.interviewDate).getTime());

        let whenHtml = "";

        if (hasDate) {

            const relative = this.relativeDay(item.interviewDate);

            const cssClass = relative.cssClass
                ? " " + relative.cssClass
                : "";

            whenHtml = `
                <div class="followup-date">
                    ${this.formatDateTime(item.interviewDate)}
                </div>
                <div class="interview-relative${cssClass}">
                    ${relative.text}
                </div>
            `;

        } else {

            whenHtml = `
                <div class="followup-date">Date not fixed yet</div>
            `;
        }

        const phone = String(item.recruiterPhone || "")
            .replace(/[^0-9+]/g, "");

        const recruiterParts = [];

        if (item.recruiter) {
            recruiterParts.push(this.escape(item.recruiter));
        }

        if (phone) {
            recruiterParts.push(
                `<a href="tel:${phone}">${this.escape(item.recruiterPhone)}</a>`
            );
        }

        const recruiterHtml = recruiterParts.length
            ? `<p>Recruiter: ${recruiterParts.join(" · ")}</p>`
            : "";

        return `
            <div class="followup-item">

                <div>
                    <h3>${this.escape(item.company)}</h3>
                    <p>${this.escape(item.position)}</p>
                    <p>${this.statusBadge(item.status)}</p>
                    ${recruiterHtml}
                </div>

                <div class="interview-when">
                    ${whenHtml}
                    <button
                        class="action-button"
                        data-action="edit"
                        data-id="${this.escape(item.id)}">
                        Edit
                    </button>
                </div>

            </div>
        `;
    },


    relativeDay(dateString) {

        const target = new Date(dateString);
        target.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const diff = Math.round((target - today) / 86400000);

        if (diff === 0) return { text: "Today", cssClass: "is-soon" };
        if (diff === 1) return { text: "Tomorrow", cssClass: "is-soon" };
        if (diff > 1) return { text: `In ${diff} days`, cssClass: "" };
        if (diff === -1) return { text: "Yesterday", cssClass: "is-past" };

        return { text: `${Math.abs(diff)} days ago`, cssClass: "is-past" };
    },


    /* ======================================
       FOLLOW-UPS
    ====================================== */

    renderFollowups() {

        const items = this.applications
            .filter(item => item.followupDate)
            .sort((a, b) =>
                a.followupDate.localeCompare(b.followupDate)
            );

        const container =
            document.getElementById("followups-list");

        if (!items.length) {

            container.innerHTML = `
                <p class="empty-state">
                    No follow-ups scheduled.
                </p>
            `;

            return;
        }

        container.innerHTML = items.map(item => `

            <div class="followup-item">

                <div>
                    <h3>${this.escape(item.company)}</h3>

                    <p>${this.escape(item.position)}</p>

                    <p>${this.statusBadge(item.status)}</p>
                </div>

                <div class="followup-date">
                    ${this.formatDate(item.followupDate)}
                </div>

            </div>

        `).join("");
    },


    /* ======================================
       DASHBOARD FOLLOW-UPS
    ====================================== */

    renderDashboardFollowups() {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const items = this.applications
            .filter(item =>
                item.followupDate &&
                !["Rejected", "Withdrawn", "Offer"].includes(item.status)
            )
            .filter(item => {
                const normalized = this.toDateInput(item.followupDate);
                if (!normalized) return false;
                const date = new Date(normalized + "T00:00:00");
                return date >= today;
            })
            .sort((a, b) =>
                a.followupDate.localeCompare(b.followupDate)
            )
            .slice(0, 5);

        const container =
            document.getElementById("dashboard-followups");

        if (!items.length) {

            container.innerHTML = `
                <p class="empty-state">
                    No upcoming follow-ups.
                </p>
            `;

            return;
        }

        container.innerHTML = items.map(item => `

            <div class="followup-item">

                <div>
                    <h3>${this.escape(item.company)}</h3>
                    <p>${this.escape(item.position)}</p>
                </div>

                <div class="followup-date">
                    ${this.formatDate(item.followupDate)}
                </div>

            </div>

        `).join("");
    },


    /* ======================================
       RENDER ALL PAGES
    ====================================== */

    render() {

        this.renderDashboard();
        this.renderApplications();
        this.renderInterviews();
        this.renderFollowups();

    },


    /* ======================================
       HELPER FUNCTIONS
    ====================================== */

    value(id) {

        const element = document.getElementById(id);

        return element ? element.value.trim() : "";

    },


    generateId() {

        return "APP-" +
            Date.now().toString(36) +
            Math.random().toString(36).slice(2, 7);

    },


    escape(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    },


    statusBadge(status) {

        const safeStatus = this.escape(status || "Saved");

        const className = safeStatus
            .toLowerCase()
            .replace(/\s+/g, "-");

        return `
            <span class="status-badge status-${className}">
                ${safeStatus}
            </span>
        `;

    },

    toDateInput(value) {
        if (!value) return "";

        // Already in YYYY-MM-DD format
        if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
            return value.trim();
        }

        const parsed = new Date(value);
        if (isNaN(parsed.getTime())) return "";

        return [
            parsed.getFullYear(),
            String(parsed.getMonth() + 1).padStart(2, "0"),
            String(parsed.getDate()).padStart(2, "0")
        ].join("-");
    },


    toDateTimeInput(value) {
        if (!value) return "";

        // Already in YYYY-MM-DDTHH:mm format
        if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value.trim())) {
            return value.trim().slice(0, 16);
        }

        const parsed = new Date(value);
        if (isNaN(parsed.getTime())) return "";

        const datePart = this.toDateInput(parsed);
        const timePart = [
            String(parsed.getHours()).padStart(2, "0"),
            String(parsed.getMinutes()).padStart(2, "0")
        ].join(":");

        return `${datePart}T${timePart}`;
    },


    formatDate(date) {

        const normalized = this.toDateInput(date);
        if (!normalized) return "-";

        const parsed = new Date(normalized + "T00:00:00");

        if (isNaN(parsed.getTime())) return "-";

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    },


    formatDateTime(date) {

        if (!date) return "Date not specified";

        const parsed = new Date(date);

        if (isNaN(parsed.getTime())) return "Date not specified";

        return parsed.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

    },


    notify(message, isError = false) {

        const notification =
            document.getElementById("notification");

        notification.textContent = message;

        notification.classList.toggle("error", isError);

        notification.classList.add("show");

        clearTimeout(this.notificationTimer);

        this.notificationTimer = setTimeout(() => {
            notification.classList.remove("show");
        }, 3000);

    }

};


/* ==========================================
   START APPLICATION
========================================== */

document.addEventListener("DOMContentLoaded", () => {
    App.init();
});