/* =========================================================
   CARBONTRACK — PROFILE JS

   Frontend-only profile logic.

   Includes:
   - Session validation
   - User profile rendering
   - Carbon tracking statistics
   - Logout
   - Change Password
   - SHA-256 password hashing

   Production note:
   Password management and JWT handling must move to
   the backend when the real authentication system is connected.
========================================================= */


document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    /* =========================================================
       STORAGE KEYS
    ========================================================== */

    const STORAGE = {

        USER:
            "carbonTrackUser",

        TOKEN:
            "carbonTrackAccessToken",

        LOGGED_IN:
            "carbonTrackLoggedIn",

        USERS:
            "carbonTrackUsers",

        STATS:
            "carbonTrackStats"

    };


    /* =========================================================
       DOM ELEMENTS
    ========================================================== */

    const logoutButton =
        document.getElementById(
            "logoutButton"
        );


    const profileLogoutButton =
        document.getElementById(
            "profileLogoutButton"
        );


    const profileAvatar =
        document.getElementById(
            "profileAvatar"
        );


    const profileName =
        document.getElementById(
            "profileName"
        );


    const profileEmail =
        document.getElementById(
            "profileEmail"
        );


    const accountStatus =
        document.getElementById(
            "accountStatus"
        );


    const firstName =
        document.getElementById(
            "firstName"
        );


    const lastName =
        document.getElementById(
            "lastName"
        );


    const emailAddress =
        document.getElementById(
            "emailAddress"
        );


    const memberSince =
        document.getElementById(
            "memberSince"
        );


    const totalFootprint =
        document.getElementById(
            "totalFootprint"
        );


    const receiptCount =
        document.getElementById(
            "receiptCount"
        );


    const averageFootprint =
        document.getElementById(
            "averageFootprint"
        );


    /* =========================================================
       CHANGE PASSWORD ELEMENTS
    ========================================================== */

    const changePasswordButton =
        document.getElementById(
            "changePasswordButton"
        );


    const passwordModal =
        document.getElementById(
            "passwordModal"
        );


    const closePasswordModal =
        document.getElementById(
            "closePasswordModal"
        );


    const cancelPasswordButton =
        document.getElementById(
            "cancelPasswordButton"
        );


    const changePasswordForm =
        document.getElementById(
            "changePasswordForm"
        );


    const currentPassword =
        document.getElementById(
            "currentPassword"
        );


    const newPassword =
        document.getElementById(
            "newPassword"
        );


    const confirmNewPassword =
        document.getElementById(
            "confirmNewPassword"
        );


    const currentPasswordError =
        document.getElementById(
            "currentPasswordError"
        );


    const newPasswordError =
        document.getElementById(
            "newPasswordError"
        );


    const confirmNewPasswordError =
        document.getElementById(
            "confirmNewPasswordError"
        );


    const savePasswordButton =
        document.getElementById(
            "savePasswordButton"
        );


    const toast =
        document.getElementById(
            "toast"
        );


    /* =========================================================
       GET STORED USER
    ========================================================== */

    function getStoredUser() {

        try {

            const raw =
                localStorage.getItem(
                    STORAGE.USER
                );


            if (!raw) {

                return null;
            }


            return JSON.parse(
                raw
            );


        } catch (error) {

            console.error(
                "Unable to read stored user:",
                error
            );

            return null;
        }
    }


    /* =========================================================
       GET STORED USERS
    ========================================================== */

    function getStoredUsers() {

        try {

            const raw =
                localStorage.getItem(
                    STORAGE.USERS
                );


            if (!raw) {

                return [];
            }


            const users =
                JSON.parse(
                    raw
                );


            return Array.isArray(users)
                ? users
                : [];


        } catch (error) {

            console.error(
                "Unable to read stored users:",
                error
            );

            return [];
        }
    }


    /* =========================================================
       SAVE STORED USERS
    ========================================================== */

    function saveStoredUsers(
        users
    ) {

        localStorage.setItem(
            STORAGE.USERS,
            JSON.stringify(users)
        );
    }


    /* =========================================================
       TOKEN PAYLOAD
    ========================================================== */

    function getTokenPayload(
        token
    ) {

        if (!token) {

            return null;
        }


        try {

            const parts =
                token.split(".");


            if (
                parts.length !== 3
            ) {

                return null;
            }


            let payloadBase64 =
                parts[1]
                    .replace(
                        /-/g,
                        "+"
                    )
                    .replace(
                        /_/g,
                        "/"
                    );


            while (
                payloadBase64.length % 4 !== 0
            ) {

                payloadBase64 += "=";
            }


            return JSON.parse(
                atob(
                    payloadBase64
                )
            );


        } catch (error) {

            return null;
        }
    }


    /* =========================================================
       TOKEN CHECK
    ========================================================== */

    function isTokenUsable(
        token
    ) {

        const payload =
            getTokenPayload(
                token
            );


        if (
            !payload ||
            !payload.exp
        ) {

            return false;
        }


        return (
            payload.exp >
            Math.floor(
                Date.now() / 1000
            )
        );
    }


    /* =========================================================
       CLEAR SESSION
    ========================================================== */

    function clearSession() {

        localStorage.removeItem(
            STORAGE.TOKEN
        );


        localStorage.removeItem(
            STORAGE.USER
        );


        localStorage.removeItem(
            STORAGE.LOGGED_IN
        );
    }


    /* =========================================================
       SESSION CHECK
    ========================================================== */

    function checkSession() {

        const loggedIn =
            localStorage.getItem(
                STORAGE.LOGGED_IN
            );


        const token =
            localStorage.getItem(
                STORAGE.TOKEN
            );


        const user =
            getStoredUser();


        if (
            loggedIn !== "true" ||
            !token ||
            !user
        ) {

            window.location.href =
                "../Login-sign up/Login.html";

            return false;
        }


        if (
            !isTokenUsable(
                token
            )
        ) {

            clearSession();


            window.location.href =
                "../Login-sign up/Login.html";

            return false;
        }


        return true;
    }


    /* =========================================================
       GET INITIALS
    ========================================================== */

    function getInitials(
        first,
        last
    ) {

        const firstInitial =
            first
                ? first
                    .charAt(0)
                    .toUpperCase()
                : "";


        const lastInitial =
            last
                ? last
                    .charAt(0)
                    .toUpperCase()
                : "";


        return (
            `${firstInitial}${lastInitial}` ||
            "CT"
        );
    }


    /* =========================================================
       MEMBER DATE
    ========================================================== */

    function formatMemberDate(
        user
    ) {

        let rawDate =
            user &&
            user.createdAt;


        if (!rawDate) {

            const users =
                getStoredUsers();


            const matchingUser =
                users.find(
                    item =>
                        (
                            user.id &&
                            item.id ===
                            user.id
                        ) ||
                        (
                            user.email &&
                            item.email ===
                            user.email
                        )
                );


            rawDate =
                matchingUser &&
                matchingUser.createdAt;
        }


        if (!rawDate) {

            return "Recently joined";
        }


        const date =
            new Date(
                rawDate
            );


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return "Recently joined";
        }


        return date.toLocaleDateString(
            "en-IN",
            {
                day:
                    "numeric",

                month:
                    "long",

                year:
                    "numeric"
            }
        );
    }


    /* =========================================================
       RENDER PROFILE
    ========================================================== */

    function renderProfile() {

        const user =
            getStoredUser();


        if (!user) {

            return;
        }


        const fullName =
            [
                user.firstName,
                user.lastName
            ]
                .filter(Boolean)
                .join(" ");


        const displayName =
            fullName ||
            "CarbonTrack User";


        profileAvatar.textContent =
            getInitials(
                user.firstName,
                user.lastName
            );


        profileName.textContent =
            displayName;


        profileEmail.textContent =
            user.email ||
            "No email available";


        accountStatus.textContent =
            "ACTIVE ACCOUNT";


        firstName.textContent =
            user.firstName ||
            "Not provided";


        lastName.textContent =
            user.lastName ||
            "Not provided";


        emailAddress.textContent =
            user.email ||
            "Not provided";


        memberSince.textContent =
            formatMemberDate(
                user
            );
    }


    /* =========================================================
       RENDER TRACKING STATS
    ========================================================== */

    function renderStats() {

        let stats = {

            totalFootprint:
                18.6,

            receipts:
                24,

            trackedDays:
                8,

            previousMonth:
                21.1

        };


        try {

            const raw =
                localStorage.getItem(
                    STORAGE.STATS
                );


            if (raw) {

                const storedStats =
                    JSON.parse(
                        raw
                    );


                if (
                    storedStats &&
                    typeof storedStats ===
                    "object"
                ) {

                    stats = {
                        ...stats,
                        ...storedStats
                    };
                }
            }


        } catch (error) {

            console.warn(
                "Unable to read tracking stats:",
                error
            );
        }


        const footprint =
            Number(
                stats.totalFootprint
            ) || 0;


        const receipts =
            Number(
                stats.receipts
            ) || 0;


        const average =
            receipts > 0
                ? footprint / receipts
                : 0;


        totalFootprint.textContent =
            `${footprint.toFixed(1)} kg`;


        receiptCount.textContent =
            String(
                receipts
            );


        averageFootprint.textContent =
            `${average.toFixed(2)} kg`;
    }


    /* =========================================================
       TOAST
    ========================================================== */

    function showToast(
        message
    ) {

        if (!toast) {

            return;
        }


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
                2500
            );
    }


    /* =========================================================
       OPEN PASSWORD MODAL
    ========================================================== */

    function openPasswordModal() {

        clearPasswordErrors();


        changePasswordForm.reset();


        passwordModal.hidden =
            false;


        document.body.classList.add(
            "modal-open"
        );


        setTimeout(
            () => {

                currentPassword.focus();

            },
            0
        );
    }


    /* =========================================================
       CLOSE PASSWORD MODAL
    ========================================================== */

    function closePasswordModalView() {

        passwordModal.hidden =
            true;


        document.body.classList.remove(
            "modal-open"
        );


        changePasswordForm.reset();


        clearPasswordErrors();
    }


    /* =========================================================
       SET FIELD ERROR
    ========================================================== */

    function setError(
        input,
        errorElement,
        message
    ) {

        input.classList.add(
            "input-error"
        );


        errorElement.textContent =
            message;
    }


    /* =========================================================
       CLEAR PASSWORD ERRORS
    ========================================================== */

    function clearPasswordErrors() {

        [
            currentPassword,
            newPassword,
            confirmNewPassword
        ]
            .forEach(
                input => {

                    input.classList.remove(
                        "input-error"
                    );

                }
            );


        currentPasswordError.textContent =
            "";


        newPasswordError.textContent =
            "";


        confirmNewPasswordError.textContent =
            "";
    }


    /* =========================================================
       BYTES → BASE64URL
    ========================================================== */

    function bytesToBase64Url(
        bytes
    ) {

        let binary =
            "";


        for (
            let index = 0;
            index < bytes.length;
            index += 1
        ) {

            binary +=
                String.fromCharCode(
                    bytes[index]
                );
        }


        return btoa(
            binary
        )
            .replace(
                /\+/g,
                "-"
            )
            .replace(
                /\//g,
                "_"
            )
            .replace(
                /=+$/g,
                ""
            );
    }


    /* =========================================================
       PASSWORD HASH
    ========================================================== */

    async function hashPassword(
        password
    ) {

        const data =
            new TextEncoder().encode(
                password
            );


        const hashBuffer =
            await crypto.subtle.digest(
                "SHA-256",
                data
            );


        return bytesToBase64Url(
            new Uint8Array(
                hashBuffer
            )
        );
    }


    /* =========================================================
       CHANGE PASSWORD
    ========================================================== */

    async function changePassword(
        event
    ) {

        event.preventDefault();


        clearPasswordErrors();


        const current =
            currentPassword.value;


        const next =
            newPassword.value;


        const confirm =
            confirmNewPassword.value;


        let valid =
            true;


        /* ---------------------------------------------
           CURRENT PASSWORD
        ---------------------------------------------- */

        if (!current) {

            setError(
                currentPassword,
                currentPasswordError,
                "Enter your current password."
            );


            valid =
                false;
        }


        /* ---------------------------------------------
           NEW PASSWORD
        ---------------------------------------------- */

        if (!next) {

            setError(
                newPassword,
                newPasswordError,
                "Enter a new password."
            );


            valid =
                false;

        } else if (
            next.length < 6
        ) {

            setError(
                newPassword,
                newPasswordError,
                "Password must contain at least 6 characters."
            );


            valid =
                false;
        }


        /* ---------------------------------------------
           CONFIRM PASSWORD
        ---------------------------------------------- */

        if (!confirm) {

            setError(
                confirmNewPassword,
                confirmNewPasswordError,
                "Confirm your new password."
            );


            valid =
                false;

        } else if (
            next !== confirm
        ) {

            setError(
                confirmNewPassword,
                confirmNewPasswordError,
                "Passwords do not match."
            );


            valid =
                false;
        }


        if (!valid) {

            return;
        }


        /* ---------------------------------------------
           CURRENT USER
        ---------------------------------------------- */

        const user =
            getStoredUser();


        if (
            !user ||
            !user.email
        ) {

            showToast(
                "Unable to identify the current account."
            );

            return;
        }


        /* ---------------------------------------------
           USERS
        ---------------------------------------------- */

        const users =
            getStoredUsers();


        const userIndex =
            users.findIndex(
                item =>
                    (
                        user.id &&
                        item.id ===
                        user.id
                    ) ||
                    item.email ===
                    user.email
            );


        if (
            userIndex === -1
        ) {

            showToast(
                "Account record not found."
            );

            return;
        }


        savePasswordButton.disabled =
            true;


        savePasswordButton.textContent =
            "Updating...";


        try {

            /* -----------------------------------------
               HASH CURRENT PASSWORD
            ------------------------------------------ */

            const currentHash =
                await hashPassword(
                    current
                );


            /* -----------------------------------------
               CHECK CURRENT PASSWORD
            ------------------------------------------ */

            if (
                users[userIndex].passwordHash !==
                currentHash
            ) {

                setError(
                    currentPassword,
                    currentPasswordError,
                    "Current password is incorrect."
                );

                return;
            }


            /* -----------------------------------------
               PREVENT SAME PASSWORD
            ------------------------------------------ */

            if (
                current === next
            ) {

                setError(
                    newPassword,
                    newPasswordError,
                    "New password must be different from the current password."
                );

                return;
            }


            /* -----------------------------------------
               UPDATE PASSWORD
            ------------------------------------------ */

            users[userIndex].passwordHash =
                await hashPassword(
                    next
                );


            users[userIndex].updatedAt =
                new Date().toISOString();


            saveStoredUsers(
                users
            );


            /* -----------------------------------------
               SUCCESS
            ------------------------------------------ */

            closePasswordModalView();


            showToast(
                "Password changed successfully."
            );


        } catch (error) {

            console.error(
                "Change password error:",
                error
            );


            showToast(
                "Unable to change password. Please try again."
            );


        } finally {

            savePasswordButton.disabled =
                false;


            savePasswordButton.textContent =
                "Update Password";
        }
    }


    /* =========================================================
       LOGOUT
    ========================================================== */

    function logout() {

        clearSession();


        showToast(
            "Logged out successfully."
        );


        setTimeout(
            () => {

                window.location.href =
                    "../Login-sign up/Login.html";

            },
            650
        );
    }


    /* =========================================================
       CHANGE PASSWORD EVENTS
    ========================================================== */

    changePasswordButton.addEventListener(
        "click",
        openPasswordModal
    );


    closePasswordModal.addEventListener(
        "click",
        closePasswordModalView
    );


    cancelPasswordButton.addEventListener(
        "click",
        closePasswordModalView
    );


    changePasswordForm.addEventListener(
        "submit",
        changePassword
    );


    /* =========================================================
       MODAL BACKGROUND CLICK
    ========================================================== */

    passwordModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                passwordModal
            ) {

                closePasswordModalView();
            }
        }
    );


    /* =========================================================
       ESCAPE KEY
    ========================================================== */

    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Escape" &&
                !passwordModal.hidden
            ) {

                closePasswordModalView();
            }
        }
    );


    /* =========================================================
       LOGOUT EVENTS
    ========================================================== */

    logoutButton.addEventListener(
        "click",
        logout
    );


    profileLogoutButton.addEventListener(
        "click",
        logout
    );


    /* =========================================================
       INITIALIZE
    ========================================================== */

    if (
        !checkSession()
    ) {

        return;
    }


    renderProfile();


    renderStats();

});