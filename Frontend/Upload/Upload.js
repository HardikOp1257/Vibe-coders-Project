/* =========================================================
   CARBONTRACK — UPLOAD JS
========================================================= */

document.addEventListener("DOMContentLoaded", async () => {

    "use strict";


    /* =========================================================
       STORAGE
    ========================================================= */

    const STORAGE = {

        TOKEN:
            "carbonTrackAccessToken",

        USER:
            "carbonTrackUser",

        LOGGED_IN:
            "carbonTrackLoggedIn",

        STATS:
            "carbonTrackStats",

        LAST_ANALYSIS:
            "carbonTrackLastAnalysis"

    };


    const JWT_SECRET =
        "carbontrack-demo-secret";


    /* =========================================================
       JWT VERIFICATION
    ========================================================= */

    async function createSignature(
        data,
        secret
    ) {

        const key =
            await crypto.subtle.importKey(
                "raw",
                new TextEncoder().encode(secret),
                {
                    name: "HMAC",
                    hash: "SHA-256"
                },
                false,
                ["sign"]
            );


        const signature =
            await crypto.subtle.sign(
                "HMAC",
                key,
                new TextEncoder().encode(data)
            );


        let binary = "";


        new Uint8Array(signature)
            .forEach(
                byte => {
                    binary +=
                        String.fromCharCode(byte);
                }
            );


        return btoa(binary)
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/g, "");
    }


    async function verifyToken(token) {

        if (!token) {
            return false;
        }


        try {

            const parts =
                token.split(".");


            if (
                parts.length !== 3
            ) {
                return false;
            }


            const signature =
                await createSignature(
                    `${parts[0]}.${parts[1]}`,
                    JWT_SECRET
                );


            if (
                signature !== parts[2]
            ) {
                return false;
            }


            let payload =
                parts[1]
                    .replace(/-/g, "+")
                    .replace(/_/g, "/");


            while (
                payload.length % 4 !== 0
            ) {
                payload += "=";
            }


            const decoded =
                JSON.parse(
                    atob(payload)
                );


            return (
                decoded.exp >
                Math.floor(
                    Date.now() / 1000
                )
            );


        } catch (error) {

            console.error(
                "JWT verification error:",
                error
            );

            return false;
        }
    }


    const token =
        localStorage.getItem(
            STORAGE.TOKEN
        );


    const loggedIn =
        localStorage.getItem(
            STORAGE.LOGGED_IN
        );


    const user =
        localStorage.getItem(
            STORAGE.USER
        );


    if (
        loggedIn !== "true" ||
        !token ||
        !user ||
        !(await verifyToken(token))
    ) {

        localStorage.removeItem(
            STORAGE.TOKEN
        );

        localStorage.removeItem(
            STORAGE.USER
        );

        localStorage.removeItem(
            STORAGE.LOGGED_IN
        );


        window.location.replace(
            "../Login-sign up/Login.html"
        );

        return;
    }


    /* =========================================================
       DOM
    ========================================================= */

    const dropZone =
        document.getElementById(
            "dropZone"
        );

    const browseButton =
        document.getElementById(
            "browseButton"
        );

    const fileInput =
        document.getElementById(
            "fileInput"
        );

    const filePreview =
        document.getElementById(
            "filePreview"
        );

    const fileIcon =
        document.getElementById(
            "fileIcon"
        );

    const fileName =
        document.getElementById(
            "fileName"
        );

    const fileSize =
        document.getElementById(
            "fileSize"
        );

    const removeFile =
        document.getElementById(
            "removeFile"
        );

    const imagePreviewWrapper =
        document.getElementById(
            "imagePreviewWrapper"
        );

    const imagePreview =
        document.getElementById(
            "imagePreview"
        );

    const analyzeButton =
        document.getElementById(
            "analyzeButton"
        );

    const resultSection =
        document.getElementById(
            "resultSection"
        );

    const resultCarbon =
        document.getElementById(
            "resultCarbon"
        );

    const productsDetected =
        document.getElementById(
            "productsDetected"
        );

    const receiptTotal =
        document.getElementById(
            "receiptTotal"
        );

    const productTableBody =
        document.getElementById(
            "productTableBody"
        );

    const analyzeAnotherButton =
        document.getElementById(
            "analyzeAnotherButton"
        );

    const logoutButton =
        document.getElementById(
            "logoutButton"
        );

    const toast =
        document.getElementById(
            "toast"
        );


    let selectedFile = null;


    /* =========================================================
       DEMO OCR RESULT
    ========================================================= */

    const demoProducts = [

        {
            product: "Rice",
            category: "Food",
            quantity: "2 kg",
            carbon: 1.20
        },

        {
            product: "Milk",
            category: "Food",
            quantity: "2 L",
            carbon: 0.80
        },

        {
            product: "Vegetables",
            category: "Food",
            quantity: "1.5 kg",
            carbon: 0.36
        },

        {
            product: "Biscuits",
            category: "Packaged Food",
            quantity: "2 packs",
            carbon: 0.22
        },

        {
            product: "Soap",
            category: "Household",
            quantity: "1 unit",
            carbon: 0.26
        }

    ];


    /* =========================================================
       TOAST
    ========================================================= */

    function showToast(message) {

        toast.textContent =
            message;

        toast.classList.add(
            "show"
        );


        clearTimeout(
            showToast.timer
        );


        showToast.timer =
            setTimeout(
                () => {

                    toast.classList.remove(
                        "show"
                    );

                },
                2300
            );
    }


    /* =========================================================
       FILE HELPERS
    ========================================================= */

    function formatSize(bytes) {

        if (
            bytes <
            1024
        ) {

            return `${bytes} B`;
        }


        if (
            bytes <
            1024 * 1024
        ) {

            return `${(
                bytes / 1024
            ).toFixed(1)} KB`;
        }


        return `${(
            bytes /
            (1024 * 1024)
        ).toFixed(2)} MB`;
    }


    function extension(name) {

        return name
            .split(".")
            .pop()
            .toUpperCase();
    }


    function validateFile(file) {

        if (!file) {

            return {
                valid: false,
                message: "Please select a file."
            };
        }


        const allowed =
            [
                "image/jpeg",
                "image/png",
                "application/pdf"
            ];


        const allowedExtensions =
            [
                "JPG",
                "JPEG",
                "PNG",
                "PDF"
            ];


        const ext =
            extension(
                file.name
            );


        if (
            !allowed.includes(
                file.type
            ) &&
            !allowedExtensions.includes(
                ext
            )
        ) {

            return {
                valid: false,
                message:
                    "Please use JPG, JPEG, PNG or PDF."
            };
        }


        if (
            file.size >
            10 * 1024 * 1024
        ) {

            return {
                valid: false,
                message:
                    "Maximum file size is 10 MB."
            };
        }


        return {
            valid: true
        };
    }


    /* =========================================================
       HANDLE FILE
    ========================================================= */

    function handleFile(file) {

        const validation =
            validateFile(file);


        if (!validation.valid) {

            showToast(
                validation.message
            );

            return;
        }


        selectedFile =
            file;


        fileName.textContent =
            file.name;


        fileSize.textContent =
            formatSize(
                file.size
            );


        fileIcon.textContent =
            extension(
                file.name
            );


        filePreview.hidden =
            false;


        analyzeButton.disabled =
            false;


        if (
            file.type ===
                "image/jpeg" ||
            file.type ===
                "image/png"
        ) {

            const reader =
                new FileReader();


            reader.onload =
                event => {

                    imagePreview.src =
                        event.target.result;

                    imagePreviewWrapper.hidden =
                        false;
                };


            reader.readAsDataURL(
                file
            );

        } else {

            imagePreviewWrapper.hidden =
                true;

            imagePreview.src =
                "";
        }


        updateSteps(
            2
        );


        showToast(
            "Receipt selected."
        );
    }


    /* =========================================================
       STEPS
    ========================================================= */

    function updateSteps(stepNumber) {

        document
            .querySelectorAll(
                ".step"
            )
            .forEach(
                (step, index) => {

                    if (
                        index + 1 <=
                        stepNumber
                    ) {

                        step.classList.add(
                            "active"
                        );

                    } else {

                        step.classList.remove(
                            "active"
                        );
                    }
                }
            );
    }


    /* =========================================================
       FILE INPUT
    ========================================================= */

    fileInput.addEventListener(
        "change",
        () => {

            const file =
                fileInput.files[0];


            if (file) {

                handleFile(
                    file
                );
            }
        }
    );


    browseButton.addEventListener(
        "click",
        event => {

            event.stopPropagation();

            fileInput.click();
        }
    );


    dropZone.addEventListener(
        "click",
        event => {

            if (
                event.target.closest(
                    ".browse-btn"
                )
            ) {
                return;
            }


            fileInput.click();
        }
    );


    dropZone.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter" ||
                event.key === " "
            ) {

                event.preventDefault();

                fileInput.click();
            }
        }
    );


    /* =========================================================
       DRAG AND DROP
    ========================================================= */

    dropZone.addEventListener(
        "dragover",
        event => {

            event.preventDefault();

            dropZone.classList.add(
                "dragover"
            );
        }
    );


    dropZone.addEventListener(
        "dragleave",
        () => {

            dropZone.classList.remove(
                "dragover"
            );
        }
    );


    dropZone.addEventListener(
        "drop",
        event => {

            event.preventDefault();

            dropZone.classList.remove(
                "dragover"
            );


            const file =
                event.dataTransfer.files[0];


            if (file) {

                handleFile(
                    file
                );
            }
        }
    );


    /* =========================================================
       REMOVE FILE
    ========================================================= */

    removeFile.addEventListener(
        "click",
        () => {

            selectedFile =
                null;

            fileInput.value =
                "";

            filePreview.hidden =
                true;

            imagePreviewWrapper.hidden =
                true;

            imagePreview.src =
                "";

            analyzeButton.disabled =
                true;

            resultSection.hidden =
                true;

            updateSteps(
                1
            );
        }
    );


    /* =========================================================
       ESCAPE HTML
    ========================================================= */

    function escapeHTML(value) {

        return String(value)

            .replace(
                /&/g,
                "&amp;"
            )

            .replace(
                /</g,
                "&lt;"
            )

            .replace(
                />/g,
                "&gt;"
            )

            .replace(
                /"/g,
                "&quot;"
            )

            .replace(
                /'/g,
                "&#039;"
            );
    }


    /* =========================================================
       UPDATE DASHBOARD STATS
    ========================================================= */

    function updateDashboardStats(
        carbon
    ) {

        const defaults = {

            totalFootprint: 18.6,

            receipts: 24,

            trackedDays: 8,

            previousMonth: 21.1

        };


        let stats = defaults;


        try {

            const saved =
                localStorage.getItem(
                    STORAGE.STATS
                );


            if (saved) {

                stats =
                    JSON.parse(
                        saved
                    );
            }

        } catch (error) {

            console.warn(
                "Unable to load stats:",
                error
            );
        }


        stats.totalFootprint =
            Number(
                stats.totalFootprint
            ) +
            carbon;


        stats.receipts =
            Number(
                stats.receipts
            ) +
            1;


        stats.trackedDays =
            Number(
                stats.trackedDays
            ) +
            1;


        localStorage.setItem(
            STORAGE.STATS,
            JSON.stringify(stats)
        );
    }


    /* =========================================================
       ANALYSIS
    ========================================================= */

    analyzeButton.addEventListener(
        "click",
        async () => {

            if (!selectedFile) {

                showToast(
                    "Please select a receipt first."
                );

                return;
            }


            analyzeButton.disabled =
                true;


            analyzeButton.textContent =
                "Processing receipt...";


            updateSteps(
                3
            );


            await new Promise(
                resolve =>
                    setTimeout(
                        resolve,
                        1500
                    )
            );


            const totalCarbon =
                demoProducts.reduce(
                    (
                        total,
                        product
                    ) =>
                        total +
                        product.carbon,
                    0
                );


            const totalReceipt =
                1240;


            resultCarbon.textContent =
                `${totalCarbon.toFixed(2)} kg`;


            productsDetected.textContent =
                demoProducts.length;


            receiptTotal.textContent =
                `₹ ${
                    totalReceipt.toLocaleString(
                        "en-IN"
                    )
                }`;


            productTableBody.innerHTML =
                "";


            demoProducts.forEach(
                product => {

                    const row =
                        document.createElement(
                            "tr"
                        );


                    row.innerHTML = `

                        <td>
                            <span class="product-name">
                                ${escapeHTML(
                                    product.product
                                )}
                            </span>
                        </td>

                        <td>
                            <span class="product-category">
                                ${escapeHTML(
                                    product.category
                                )}
                            </span>
                        </td>

                        <td>
                            ${escapeHTML(
                                product.quantity
                            )}
                        </td>

                        <td>
                            <span class="carbon-value">
                                ${product.carbon.toFixed(
                                    2
                                )} kg
                            </span>
                        </td>

                    `;


                    productTableBody.appendChild(
                        row
                    );
                }
            );


            localStorage.setItem(
                STORAGE.LAST_ANALYSIS,
                JSON.stringify({
                    fileName:
                        selectedFile.name,
                    carbon:
                        totalCarbon,
                    receiptTotal:
                        totalReceipt,
                    products:
                        demoProducts,
                    analyzedAt:
                        new Date().toISOString()
                })
            );


            updateDashboardStats(
                totalCarbon
            );


            resultSection.hidden =
                false;


            analyzeButton.disabled =
                false;


            analyzeButton.innerHTML =
                `
                <span class="analyze-icon">✓</span>
                Analysis Complete
                `;


            resultSection.scrollIntoView({
                behavior:
                    "smooth"
            });


            showToast(
                "Receipt analysis completed."
            );
        }
    );


    /* =========================================================
       ANALYZE ANOTHER
    ========================================================= */

    analyzeAnotherButton.addEventListener(
        "click",
        () => {

            selectedFile =
                null;

            fileInput.value =
                "";

            filePreview.hidden =
                true;

            imagePreviewWrapper.hidden =
                true;

            imagePreview.src =
                "";

            resultSection.hidden =
                true;

            analyzeButton.disabled =
                true;

            analyzeButton.innerHTML =
                `
                <span class="analyze-icon">✦</span>
                Analyze Receipt
                `;


            updateSteps(
                1
            );


            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        }
    );


    /* =========================================================
       LOGOUT
    ========================================================= */

    logoutButton.addEventListener(
        "click",
        () => {

            localStorage.removeItem(
                STORAGE.TOKEN
            );

            localStorage.removeItem(
                STORAGE.USER
            );

            localStorage.removeItem(
                STORAGE.LOGGED_IN
            );


            window.location.replace(
                "../Login-sign up/Login.html"
            );
        }
    );


    updateSteps(
        1
    );

});