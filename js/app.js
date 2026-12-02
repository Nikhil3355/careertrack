/* ==========================================
   CAREERTRACK - MAIN APPLICATION
========================================== */

const App = {

    applications: [],
    editingId: null,
    settings: {},
    selectedPostImage: null,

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

        // Navigation (Sidebar & View All links)
        document.querySelectorAll(".nav-link, [data-page]")
            .forEach(button => {
                button.addEventListener("click", () => {
                    this.navigate(button.dataset.page);
                });
            });

        // Add / Edit application modal
        document.getElementById("add-application-btn")
            ?.addEventListener("click", () => {
                this.openModal();
            });

        document.getElementById("close-modal")
            ?.addEventListener("click", () => this.closeModal());

        document.getElementById("cancel-modal")
            ?.addEventListener("click", () => this.closeModal());

        document.getElementById("application-form")
            ?.addEventListener("submit", event => {
                event.preventDefault();
                this.saveApplication();
            });

        document.getElementById("application-modal")
            ?.addEventListener("click", event => {
                if (event.target.id === "application-modal") {
                    this.closeModal();
                }
            });

        // Search & status filter
        document.getElementById("application-search")
            ?.addEventListener("input", () => this.renderApplications());

        document.getElementById("status-filter")
            ?.addEventListener("change", () => this.renderApplications());

        // Table actions (Edit / Delete)
        document.getElementById("applications-table")
            ?.addEventListener("click", event => {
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
            ?.addEventListener("click", event => {
                const button = event.target.closest("[data-action='edit']");
                if (!button) return;
                this.editApplication(button.dataset.id);
            });

        // Settings modal
        document.getElementById("open-settings-btn")
            ?.addEventListener("click", () => this.openSettingsModal());

        document.getElementById("close-settings-modal")
            ?.addEventListener("click", () => this.closeSettingsModal());

        document.getElementById("cancel-settings-modal")
            ?.addEventListener("click", () => this.closeSettingsModal());

        document.getElementById("settings-modal")
            ?.addEventListener("click", event => {
                if (event.target.id === "settings-modal") {
                    this.closeSettingsModal();
                }
            });

        document.getElementById("settings-form")
            ?.addEventListener("submit", event => {
                event.preventDefault();
                this.saveSettings();
            });

        // Quick Apply (AI Drafter & Screenshot Upload)
        document.getElementById("top-quick-apply-btn")
            ?.addEventListener("click", () => this.navigate("quick-apply"));

        document.getElementById("qa-post-image")
            ?.addEventListener("change", event => {
                this.handlePostImageUpload(event);
            });

        document.getElementById("quick-apply-form")
            ?.addEventListener("submit", event => {
                event.preventDefault();
                this.generateAIDraft();
            });

        document.getElementById("qa-clear-btn")
            ?.addEventListener("click", () => this.clearQuickApply());

        document.getElementById("qa-copy-btn")
            ?.addEventListener("click", () => this.copyDraftToClipboard());

        document.getElementById("qa-gmail-only-btn")
            ?.addEventListener("click", () => this.openGmailCompose());

        document.getElementById("qa-gmail-and-log-btn")
            ?.addEventListener("click", () => this.applyAndLogApplication());

        // Escape key closes active modals
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                this.closeModal();
                this.closeSettingsModal();
            }
        });
    },


    /* ======================================
       NAVIGATION
    ====================================== */

    navigate(page) {

        const validPages = [
            "dashboard",
            "quick-apply",
            "applications",
            "interviews",
            "followups"
        ];

        if (!validPages.includes(page)) return;

        const targetSection = document.getElementById(`${page}-page`);
        if (!targetSection) return;

        document.querySelectorAll(".page").forEach(section => {
            section.classList.remove("active");
        });

        targetSection.classList.add("active");

        document.querySelectorAll(".nav-link").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === page
            );
        });

        const titles = {
            dashboard: "Dashboard",
            "quick-apply": "Quick Apply",
            applications: "Applications",
            interviews: "Interviews",
            followups: "Follow-ups"
        };

        const subtitles = {
            dashboard: "Track your job search progress.",
            "quick-apply": "Draft tailored emails with Gemini and apply via Gmail.",
            applications: "Manage your job applications.",
            interviews: "Manage your interview schedule.",
            followups: "Stay connected with recruiters."
        };

        document.getElementById("page-title").textContent =
            titles[page];

        document.getElementById("page-subtitle").textContent =
            subtitles[page];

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

        const appliedDateInput = document.getElementById("applied-date");
        if (appliedDateInput) {
            appliedDateInput.value = localDate;
        }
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

        // Auto-migrate retired Gemini 2.x models
        if (!this.settings.geminiModel || /^gemini-2\./.test(this.settings.geminiModel)) {
            this.settings.geminiModel = "gemini-3.5-flash-lite";
        }

        const qaEmailSelect = document.getElementById("qa-applied-email");
        if (qaEmailSelect && this.settings.defaultAppliedEmail) {
            qaEmailSelect.value = this.settings.defaultAppliedEmail;
        }
    },


    openSettingsModal() {
        const apiKeyEl = document.getElementById("gemini-api-key");
        const modelEl = document.getElementById("gemini-model");
        const emailEl = document.getElementById("default-applied-email");
        const linkEl = document.getElementById("resume-link");
        const profileEl = document.getElementById("candidate-profile");

        if (apiKeyEl) apiKeyEl.value = this.settings.geminiApiKey || "";
        if (modelEl) modelEl.value = this.settings.geminiModel || "gemini-3.5-flash-lite";
        if (emailEl) emailEl.value = this.settings.defaultAppliedEmail || "nikhils3355@gmail.com";
        if (linkEl) linkEl.value = this.settings.resumeLink || "";
        if (profileEl) profileEl.value = this.settings.candidateProfile || "";

        document.getElementById("settings-modal")
            ?.classList.add("active");
    },


    closeSettingsModal() {
        document.getElementById("settings-modal")
            ?.classList.remove("active");
    },


    saveSettings() {
        this.settings = {
            geminiApiKey: this.value("gemini-api-key"),
            geminiModel: this.value("gemini-model") || "gemini-3.5-flash-lite",
            defaultAppliedEmail: this.value("default-applied-email"),
            resumeLink: this.value("resume-link"),
            candidateProfile: this.value("candidate-profile")
        };

        localStorage.setItem(
            "careertrack_settings",
            JSON.stringify(this.settings)
        );

        const qaEmailSelect = document.getElementById("qa-applied-email");
        if (qaEmailSelect && this.settings.defaultAppliedEmail) {
            qaEmailSelect.value = this.settings.defaultAppliedEmail;
        }

        this.closeSettingsModal();
        this.notify("Settings saved locally!");
    },


    /* ======================================
       QUICK APPLY (GEMINI AI + GMAIL)
    ====================================== */

    handlePostImageUpload(event) {
        const file = event.target.files?.[0];
        const previewWrap = document.getElementById("qa-image-preview");
        const previewImg = document.getElementById("qa-preview-img");

        if (!file) {
            this.selectedPostImage = null;
            if (previewWrap) previewWrap.style.display = "none";
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = reader.result;
            const base64Data = String(dataUrl).split(",")[1];

            this.selectedPostImage = {
                mimeType: file.type || "image/jpeg",
                data: base64Data
            };

            if (previewImg) previewImg.src = dataUrl;
            if (previewWrap) previewWrap.style.display = "block";
        };
        reader.readAsDataURL(file);
    },


    extractEmailFromText(text) {
        if (!text) return "";

        // Handle common LinkedIn obfuscations like "hr [at] company [dot] com"
        const normalized = text
            .replace(/\s*[\[\(]\s*at\s*[\]\)]\s*/gi, "@")
            .replace(/\s*[\[\(]\s*dot\s*[\]\)]\s*/gi, ".");

        const match = normalized.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        return match ? match[0].trim() : "";
    },


    extractCompanyFromEmail(email) {
        if (!email || !email.includes("@")) return "";

        const domain = email.split("@")[1].toLowerCase().trim();
        const genericDomains = [
            "gmail.com", "yahoo.com", "yahoo.co.in", "outlook.com",
            "hotmail.com", "live.com", "icloud.com", "rediffmail.com",
            "protonmail.com", "proton.me", "ymail.com"
        ];

        if (genericDomains.includes(domain)) return "";

        const parts = domain.split(".");
        const multiPartTlds = ["co", "com", "org", "net", "ac", "gov"];
        let companyPart = parts[0];

        if (parts.length >= 3 && multiPartTlds.includes(parts[parts.length - 2])) {
            companyPart = parts[parts.length - 3];
        } else if (parts.length >= 2) {
            companyPart = parts[parts.length - 2];
        }

        return companyPart
            .replace(/[-_]+/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase())
            .trim();
    },


    async generateAIDraft() {
        const apiKey = (this.settings.geminiApiKey || "").trim();
        if (!apiKey) {
            this.notify("Please save your Gemini API Key in Settings first.", true);
            this.openSettingsModal();
            return;
        }

        const jobDetails = this.value("qa-job-details");
        if (!jobDetails && !this.selectedPostImage) {
            this.notify("Please upload a LinkedIn post screenshot or paste the post text.", true);
            return;
        }

        const recruiterEmailInput = this.value("qa-recruiter-email");
        const detectedEmail = recruiterEmailInput || this.extractEmailFromText(jobDetails);
        const domainCompanyHint = this.extractCompanyFromEmail(detectedEmail);

        const jobUrl = this.value("qa-job-url");
        const model = this.settings.geminiModel || "gemini-3.5-flash-lite";
        const profile = this.settings.candidateProfile ||
            "Nikhil Shingate, ServiceNow Developer with 5 years of experience in ITSM, CSM, Service Catalog, Flow Designer, Scoped Apps, ACLs, and REST Integrations.";
        const resumeLink = this.settings.resumeLink || "";

        const btn = document.getElementById("qa-generate-btn");
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Generating Draft...";

        const prompt = `You are an expert career assistant drafting a cleanly formatted, high-converting job application email on behalf of the candidate below.

CANDIDATE PROFILE:
${profile}
${resumeLink ? `Portfolio / Resume Link: ${resumeLink}` : ""}

INPUT DETAILS:
- Recruiter Email detected from text: ${detectedEmail || "None found yet (extract from screenshot or post text if present)"}
- Company Name inferred from email domain: ${domainCompanyHint || "None (generic or missing email)"}
- Job / Post URL: ${jobUrl || "Not provided"}
- Job Description / Post Text / Custom Instructions:
${jobDetails || "Read details from the attached screenshot."}

INSTRUCTIONS:
0. If an image/screenshot of a LinkedIn post or job flyer is attached, read ALL text in the image carefully—especially any email address, company logo/name, recruiter name, job title, and required skills.
1. Extract the Recruiter Email from the screenshot or post text (if not already provided above).
2. Determine the official Company Name. If the company name is not explicitly written in the post or screenshot, derive the proper branded Company Name from the recruiter email domain (e.g., "@hcltech.com" -> "HCLTech", "@tcs.com" -> "TCS", "@capgemini.com" -> "Capgemini"). Ignore generic domains like gmail.com or yahoo.com. Only use "Hiring Team" if neither the post nor a corporate email domain gives a company name.
3. Extract the Job Position and Recruiter Name (if mentioned in the post, screenshot, or clearly present in the email prefix).
4. Write a crisp subject line (e.g., "Application for ServiceNow Developer - Nikhil Shingate (5 YOE)").
5. FORMAT THE EMAIL BODY STRICTLY WITH LINE BREAKS using blank lines between paragraphs and individual lines for bullet points and sign-off. Never write one big block of text. Follow this exact plain-text layout (no markdown asterisks or bold symbols):

Dear [Recruiter Name or Company Hiring Team],

[1-2 sentence opening expressing interest in the role at Company Name.]

Key highlights of my experience:
- [Bullet 1 tailored to the job/skills]
- [Bullet 2 tailored to the job/skills]
- [Bullet 3 tailored to the job/skills]

[1-2 sentences covering notice period/availability, mentioning the attached resume${resumeLink ? ", and including the portfolio link" : ""}.]

Best regards,
[Candidate Name]
[Phone / Portfolio link from profile if available]`;

        const parts = [{ text: prompt }];

        if (this.selectedPostImage) {
            parts.push({
                inlineData: {
                    mimeType: this.selectedPostImage.mimeType,
                    data: this.selectedPostImage.data
                }
            });
        }

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ role: "user", parts: parts }],
                        generationConfig: {
                            responseMimeType: "application/json",
                            responseSchema: {
                                type: "OBJECT",
                                properties: {
                                    company: { type: "STRING" },
                                    position: { type: "STRING" },
                                    recruiterName: { type: "STRING" },
                                    recruiterEmail: { type: "STRING" },
                                    subject: { type: "STRING" },
                                    body: { type: "STRING" }
                                },
                                required: ["company", "position", "subject", "body"]
                            }
                        }
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data?.error?.message || "Gemini API request failed.");
            }

            const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!rawText) {
                throw new Error("Empty response from Gemini.");
            }

            const parsed = JSON.parse(rawText);

            const finalEmail =
                recruiterEmailInput ||
                this.extractEmailFromText(parsed.recruiterEmail || "") ||
                detectedEmail ||
                "";

            const fallbackDomainCompany = this.extractCompanyFromEmail(finalEmail);
            const aiCompany = (parsed.company || "").trim();
            const finalCompany =
                aiCompany && aiCompany.toLowerCase() !== "hiring team"
                    ? aiCompany
                    : (fallbackDomainCompany || aiCompany || "Hiring Team");

            const formattedBody = (parsed.body || "")
                .replace(/\\n/g, "\n")
                .trim();

            document.getElementById("qa-company").value = finalCompany;
            document.getElementById("qa-position").value = parsed.position || "";
            document.getElementById("qa-recruiter-name").value = parsed.recruiterName || "";
            document.getElementById("qa-to-email").value = finalEmail;
            document.getElementById("qa-draft-subject").value = parsed.subject || "";
            document.getElementById("qa-draft-body").value = formattedBody;

            const resultCard = document.getElementById("qa-result-card");
            resultCard.style.display = "block";
            resultCard.scrollIntoView({ behavior: "smooth", block: "start" });

            this.notify("Email draft generated!");
        } catch (error) {
            console.error("Gemini error:", error);
            this.notify("AI Draft Error: " + error.message, true);
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    },


    openGmailCompose() {
        const fromEmail = this.value("qa-applied-email") || "nikhils3355@gmail.com";
        const toEmail = this.value("qa-to-email");
        const subject = this.value("qa-draft-subject");
        const body = document.getElementById("qa-draft-body").value;

        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

        if (isMobile) {
            const crlfBody = body.replace(/\r?\n/g, "\r\n");
            const mailtoUrl =
                `mailto:${toEmail}` +
                `?subject=${encodeURIComponent(subject)}` +
                `&body=${encodeURIComponent(crlfBody)}`;

            window.location.href = mailtoUrl;
            return;
        }

        const params = new URLSearchParams({
            view: "cm",
            fs: "1",
            to: toEmail,
            su: subject,
            body: body
        });

        const gmailUrl = `https://mail.google.com/mail/u/${encodeURIComponent(fromEmail)}/?${params.toString()}`;
        window.open(gmailUrl, "_blank", "noopener");
    },


    async applyAndLogApplication() {
        const company = this.value("qa-company");
        const position = this.value("qa-position");

        if (!company || !position) {
            this.notify("Please enter Company Name and Job Position before logging.", true);
            return;
        }

        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

        // On desktop, open immediately before async call so popup blockers allow it
        if (!isMobile) {
            this.openGmailCompose();
        }

        const today = new Date();
        const appliedDate = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");

        const jobUrl = this.value("qa-job-url");
        const source = jobUrl.toLowerCase().includes("linkedin.com") || jobUrl.toLowerCase().includes("lnkd.in")
            ? "LinkedIn"
            : "Recruiter";

        const application = {
            id: this.generateId(),
            company: company,
            position: position,
            jobUrl: jobUrl,
            source: source,
            status: "Applied",
            appliedEmail: this.value("qa-applied-email"),
            appliedDate: appliedDate,
            followupDate: "",
            interviewDate: "",
            currentCTC: "",
            expectedCTC: "",
            offeredCTC: "",
            recruiter: this.value("qa-recruiter-name"),
            recruiterEmail: this.value("qa-to-email"),
            recruiterPhone: "",
            notes: `Applied via Quick Apply.\nSubject: ${this.value("qa-draft-subject")}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        try {
            this.applications.unshift(application);
            await this.persistApplication(application, true);
            this.render();
            this.notify("Opened Gmail & logged application to tracker!");

            // On mobile, launch Gmail app after saving so switching apps doesn't cancel the Sheet request
            if (isMobile) {
                this.openGmailCompose();
            }
        } catch (error) {
            console.error(error);
            await this.loadApplications();
            this.render();
            this.notify("Failed to save to Sheet: " + error.message, true);

            if (isMobile) {
                this.openGmailCompose();
            }
        }
    },


    copyDraftToClipboard() {
        const subject = this.value("qa-draft-subject");
        const body = document.getElementById("qa-draft-body").value;
        const fullText = `Subject: ${subject}\n\n${body}`;

        navigator.clipboard.writeText(fullText)
            .then(() => this.notify("Subject & body copied to clipboard!"))
            .catch(() => this.notify("Unable to copy to clipboard.", true));
    },


    clearQuickApply() {
        document.getElementById("quick-apply-form")?.reset();

        if (this.settings.defaultAppliedEmail) {
            const qaEmailSelect = document.getElementById("qa-applied-email");
            if (qaEmailSelect) {
                qaEmailSelect.value = this.settings.defaultAppliedEmail;
            }
        }

        this.selectedPostImage = null;

        const previewWrap = document.getElementById("qa-image-preview");
        if (previewWrap) {
            previewWrap.style.display = "none";
        }

        const resultCard = document.getElementById("qa-result-card");
        if (resultCard) {
            resultCard.style.display = "none";
        }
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

        const appliedEmailSelect = document.getElementById("applied-email");
        if (appliedEmailSelect && this.settings.defaultAppliedEmail) {
            appliedEmailSelect.value = this.settings.defaultAppliedEmail;
        }

        document.getElementById("application-modal")
            .classList.add("active");
    },


    closeModal() {

        document.getElementById("application-modal")
            ?.classList.remove("active");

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

                application.createdAt = this.applications[index].createdAt || "";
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
                (item.position || "").toLowerCase().includes(search) ||
                (item.appliedEmail || "").toLowerCase().includes(search);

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

        const awaiting = active.filter(item =>
            item.status === "Awaiting Schedule" || timeOf(item) === null
        );

        const upcoming = active
            .filter(item =>
                item.status === "Interview" &&
                timeOf(item) !== null &&
                timeOf(item) >= now
            )
            .sort((a, b) => timeOf(a) - timeOf(b));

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

        if (diff === 0)  return { text: "Today", cssClass: "is-soon" };
        if (diff === 1)  return { text: "Tomorrow", cssClass: "is-soon" };
        if (diff > 1)    return { text: `In ${diff} days`, cssClass: "" };
        if (diff === -1) return { text: "Yesterday", cssClass: "is-past" };

        return { text: `${Math.abs(diff)} days ago`, cssClass: "is-past" };
    },


    /* ======================================
       FOLLOW-UPS
    ====================================== */

    renderFollowups() {

        const items = this.applications
            .filter(item => this.toDateInput(item.followupDate))
            .sort((a, b) =>
                this.toDateInput(a.followupDate)
                    .localeCompare(this.toDateInput(b.followupDate))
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
                this.toDateInput(item.followupDate) &&
                !["Rejected", "Withdrawn", "Offer"].includes(item.status)
            )
            .filter(item => {
                const normalized = this.toDateInput(item.followupDate);
                if (!normalized) return false;
                const date = new Date(normalized + "T00:00:00");
                return date >= today;
            })
            .sort((a, b) =>
                this.toDateInput(a.followupDate)
                    .localeCompare(this.toDateInput(b.followupDate))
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