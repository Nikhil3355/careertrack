/* ==========================================
   CAREERTRACK API CLIENT
   Google Apps Script JSONP Integration
========================================== */

const API = {

    request(action, data = {}) {

        return new Promise((resolve, reject) => {

            if (!CONFIG.API_URL) {
                reject(new Error("API URL is not configured."));
                return;
            }

            if (!CONFIG.API_TOKEN) {
                reject(new Error("API token is not configured."));
                return;
            }

            const callbackName =
                "__careerTrackCallback_" +
                Date.now() +
                "_" +
                Math.random().toString(36).slice(2);

            const params = new URLSearchParams({
                action: action,
                token: CONFIG.API_TOKEN,
                callback: callbackName,
                ...data
            });

            const script = document.createElement("script");

            const timeout = setTimeout(() => {
                cleanup();
                reject(new Error("Server request timed out."));
            }, 20000);

            function cleanup() {
                clearTimeout(timeout);
                delete window[callbackName];
                script.remove();
            }

            window[callbackName] = function(response) {

                cleanup();

                if (!response || !response.success) {
                    reject(
                        new Error(
                            response?.message || "API request failed."
                        )
                    );
                    return;
                }

                resolve(response.data);
            };

            script.onerror = function() {
                cleanup();
                reject(new Error("Unable to connect to Google Apps Script."));
            };

            script.src =
                CONFIG.API_URL + "?" + params.toString();

            document.body.appendChild(script);

        });

    },


    // Get all applications
    getApplications() {
        return this.request("getApplications");
    },


    // Get dashboard statistics
    getDashboard() {
        return this.request("getDashboard");
    },


    // Add application
    addApplication(application) {
        return this.request("addApplication", {
            payload: JSON.stringify(application)
        });
    },


    // Update application
    updateApplication(application) {
        return this.request("updateApplication", {
            payload: JSON.stringify(application)
        });
    },


    // Delete application
    deleteApplication(id) {
        return this.request("deleteApplication", {
            id: id
        });
    }

};