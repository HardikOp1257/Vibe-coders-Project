/* =========================================================
   CARBONTRACK — LOGIN JS

   Login + Sign Up in the same HTML page.

   Frontend JWT prototype:
   - Password SHA-256 hash
   - Local account storage
   - JWT creation
   - JWT session storage
   - Login
   - Signup
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    /* =========================================================
       STORAGE
    ========================================================= */

    const STORAGE = {
        USERS: "carbonTrackUsers",
        TOKEN: "carbonTrackAccessToken",
        USER: "carbonTrackUser",
        LOGGED_IN: "carbonTrackLoggedIn",
        STATS: "carbonTrackStats"
    };


    /* =========================================================
       FRONTEND DEMO JWT SECRET
       Production signing MUST move to backend.
    ========================================================= */

    const JWT_SECRET =
        "carbontrack-demo-secret";


    const TOKEN_DURATION =
        60 * 60;


    /* =========================================================
       DOM
    ========================================================= */

    const loginView =
        document.getElementById("loginView");

    const signupView =
        document.getElementById("signupView");

    const showSignupButton =
        document.getElementById("showSignupButton");

    const showLoginButton =
        document.getElementById("showLoginButton");

    const loginForm =
        document.getElementById("loginForm");

    const signupForm =
        document.getElementById("signupForm");

    const loginEmail =
        document.getElementById("loginEmail");

    const loginPassword =
        document.getElementById("loginPassword");

    const signupFirstName =
        document.getElementById("signupFirstName");

    const signupLastName =
        document.getElementById("signupLastName");

    const signupEmail =
        document.getElementById("signupEmail");

    const signupPassword =
        document.getElementById("signupPassword");

    const signupConfirmPassword =
        document.getElementById("signupConfirmPassword");

    const termsCheckbox =
        document.getElementById("termsCheckbox");

    const loginButton =
        document.getElementById("loginButton");

    const signupButton =
        document.getElementById("signupButton");

    const toast =
        document.getElementById("toast");


    /* =========================================================
       TOAST
    ========================================================= */

    function showToast(message) {

        toast.textContent = message;

        toast.classList.add("show");

        clearTimeout(showToast.timer);

        showToast.timer =
            setTimeout(() => {
                toast.classList.remove("show");
            }, 2500);
    }


    /* =========================================================
       VIEW SWITCH
    ========================================================= */

    function showLogin() {

        loginView.hidden = false;

        signupView.hidden = true;

        clearErrors();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }


    function showSignup() {

        loginView.hidden = true;

        signupView.hidden = false;

        clearErrors();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }


    showSignupButton.addEventListener(
        "click",
        showSignup
    );


    showLoginButton.addEventListener(
        "click",
        showLogin
    );


    /* =========================================================
       GET USERS
    ========================================================= */

    function getUsers() {

        try {

            const data =
                localStorage.getItem(
                    STORAGE.USERS
                );

            if (!data) {
                return [];
            }

            const users =
                JSON.parse(data);

            return Array.isArray(users)
                ? users
                : [];

        } catch (error) {

            console.error(
                "Unable to read users:",
                error
            );

            return [];
        }
    }


    /* =========================================================
       SAVE USERS
    ========================================================= */

    function saveUsers(users) {

        localStorage.setItem(
            STORAGE.USERS,
            JSON.stringify(users)
        );
    }


    /* =========================================================
       EMAIL VALIDATION
    ========================================================= */

    function isValidEmail(email) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            .test(email);
    }


    /* =========================================================
       BASE64URL
    ========================================================= */

    function bytesToBase64Url(bytes) {

        let binary = "";

        for (
            let i = 0;
            i < bytes.length;
            i++
        ) {

            binary += String.fromCharCode(
                bytes[i]
            );
        }

        return btoa(binary)
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/g, "");
    }


    function stringToBase64Url(value) {

        return bytesToBase64Url(
            new TextEncoder().encode(value)
        );
    }


    /* =========================================================
       PASSWORD HASH
    ========================================================= */

    async function hashPassword(password) {

        const data =
            new TextEncoder().encode(
                password
            );

        const hash =
            await crypto.subtle.digest(
                "SHA-256",
                data
            );

        return bytesToBase64Url(
            new Uint8Array(hash)
        );
    }


    /* =========================================================
       HMAC SHA-256
    ========================================================= */

    async function createSignature(
        data,
        secret
    ) {

        const key =
            await crypto.subtle.importKey(
                "raw",
                new TextEncoder().encode(
                    secret
                ),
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

        return bytesToBase64Url(
            new Uint8Array(signature)
        );
    }


    /* =========================================================
       CREATE JWT
    ========================================================= */

    async function createJWT(user) {

        const now =
            Math.floor(
                Date.now() / 1000
            );


        const header = {
            alg: "HS256",
            typ: "JWT"
        };


        const payload = {
            sub: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            iat: now,
            exp: now + TOKEN_DURATION
        };


        const encodedHeader =
            stringToBase64Url(
                JSON.stringify(header)
            );


        const encodedPayload =
            stringToBase64Url(
                JSON.stringify(payload)
            );


        const unsignedToken =
            `${encodedHeader}.${encodedPayload}`;


        const signature =
            await createSignature(
                unsignedToken,
                JWT_SECRET
            );


        return (
            `${unsignedToken}.${signature}`
        );
    }


    /* =========================================================
       STORE SESSION
    ========================================================= */

    function storeSession(
        token,
        user
    ) {

        localStorage.setItem(
            STORAGE.TOKEN,
            token
        );


        localStorage.setItem(
            STORAGE.USER,
            JSON.stringify({
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                createdAt: user.createdAt
            })
        );


        localStorage.setItem(
            STORAGE.LOGGED_IN,
            "true"
        );
    }


    /* =========================================================
       CLEAR ERRORS
    ========================================================= */

    function clearErrors() {

        document
            .querySelectorAll(".field-error")
            .forEach(error => {

                error.textContent = "";

                error.classList.remove(
                    "show"
                );
            });


        document
            .querySelectorAll(".input-error")
            .forEach(input => {

                input.classList.remove(
                    "input-error"
                );
            });
    }


    /* =========================================================
       ERROR
    ========================================================= */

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

        errorElement.classList.add(
            "show"
        );
    }


    /* =========================================================
       PASSWORD TOGGLES
    ========================================================= */

    function setupPasswordToggle(
        buttonId,
        inputId
    ) {

        const button =
            document.getElementById(buttonId);

        const input =
            document.getElementById(inputId);


        button.addEventListener(
            "click",
            () => {

                if (
                    input.type === "password"
                ) {

                    input.type = "text";

                    button.textContent =
                        "Hide";

                } else {

                    input.type = "password";

                    button.textContent =
                        "Show";
                }
            }
        );
    }


    setupPasswordToggle(
        "loginPasswordToggle",
        "loginPassword"
    );


    setupPasswordToggle(
        "signupPasswordToggle",
        "signupPassword"
    );


    setupPasswordToggle(
        "signupConfirmPasswordToggle",
        "signupConfirmPassword"
    );


    /* =========================================================
       LOGIN VALIDATION
    ========================================================= */

    function validateLogin() {

        clearErrors();

        const email =
            loginEmail.value
                .trim()
                .toLowerCase();

        const password =
            loginPassword.value;

        let valid = true;


        const emailError =
            document.getElementById(
                "loginEmailError"
            );

        const passwordError =
            document.getElementById(
                "loginPasswordError"
            );


        if (!email) {

            setError(
                loginEmail,
                emailError,
                "Email address is required."
            );

            valid = false;

        } else if (
            !isValidEmail(email)
        ) {

            setError(
                loginEmail,
                emailError,
                "Enter a valid email address."
            );

            valid = false;
        }


        if (!password) {

            setError(
                loginPassword,
                passwordError,
                "Password is required."
            );

            valid = false;

        } else if (
            password.length < 6
        ) {

            setError(
                loginPassword,
                passwordError,
                "Password must contain at least 6 characters."
            );

            valid = false;
        }


        return {
            valid,
            email,
            password
        };
    }


    /* =========================================================
       LOGIN
    ========================================================= */

    loginForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();


            const validation =
                validateLogin();


            if (!validation.valid) {
                return;
            }


            loginButton.disabled = true;

            loginButton.textContent =
                "Logging in...";


            try {

                const users =
                    getUsers();


                const user =
                    users.find(
                        item =>
                            item.email ===
                            validation.email
                    );


                if (!user) {

                    const emailError =
                        document.getElementById(
                            "loginEmailError"
                        );


                    setError(
                        loginEmail,
                        emailError,
                        "No account found with this email."
                    );

                    return;
                }


                const enteredHash =
                    await hashPassword(
                        validation.password
                    );


                if (
                    enteredHash !==
                    user.passwordHash
                ) {

                    const passwordError =
                        document.getElementById(
                            "loginPasswordError"
                        );


                    setError(
                        loginPassword,
                        passwordError,
                        "Incorrect password."
                    );

                    return;
                }


                const token =
                    await createJWT(user);


                storeSession(
                    token,
                    user
                );


                showToast(
                    "Login successful."
                );


                setTimeout(() => {

                    window.location.replace(
                        "../Dashboard/Dashboard.html"
                    );

                }, 600);


            } catch (error) {

                console.error(
                    "Login error:",
                    error
                );

                showToast(
                    "Unable to login. Please try again."
                );


            } finally {

                loginButton.disabled = false;

                loginButton.textContent =
                    "Login";
            }
        }
    );


    /* =========================================================
       SIGNUP VALIDATION
    ========================================================= */

    function validateSignup() {

        clearErrors();


        const firstName =
            signupFirstName.value.trim();

        const lastName =
            signupLastName.value.trim();

        const email =
            signupEmail.value
                .trim()
                .toLowerCase();

        const password =
            signupPassword.value;

        const confirmPassword =
            signupConfirmPassword.value;


        let valid = true;


        const firstNameError =
            document.getElementById(
                "signupFirstNameError"
            );

        const emailError =
            document.getElementById(
                "signupEmailError"
            );

        const passwordError =
            document.getElementById(
                "signupPasswordError"
            );

        const confirmError =
            document.getElementById(
                "signupConfirmPasswordError"
            );

        const termsError =
            document.getElementById(
                "termsError"
            );


        if (!firstName) {

            setError(
                signupFirstName,
                firstNameError,
                "First name is required."
            );

            valid = false;
        }


        if (!email) {

            setError(
                signupEmail,
                emailError,
                "Email address is required."
            );

            valid = false;

        } else if (
            !isValidEmail(email)
        ) {

            setError(
                signupEmail,
                emailError,
                "Enter a valid email address."
            );

            valid = false;
        }


        if (!password) {

            setError(
                signupPassword,
                passwordError,
                "Password is required."
            );

            valid = false;

        } else if (
            password.length < 6
        ) {

            setError(
                signupPassword,
                passwordError,
                "Password must contain at least 6 characters."
            );

            valid = false;
        }


        if (!confirmPassword) {

            setError(
                signupConfirmPassword,
                confirmError,
                "Please confirm your password."
            );

            valid = false;

        } else if (
            password !== confirmPassword
        ) {

            setError(
                signupConfirmPassword,
                confirmError,
                "Passwords do not match."
            );

            valid = false;
        }


        if (
            !termsCheckbox.checked
        ) {

            termsError.textContent =
                "Please accept the terms to continue.";

            termsError.classList.add(
                "show"
            );

            valid = false;
        }


        return {
            valid,
            firstName,
            lastName,
            email,
            password
        };
    }


    /* =========================================================
       SIGNUP
    ========================================================= */

    signupForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();


            const validation =
                validateSignup();


            if (!validation.valid) {
                return;
            }


            signupButton.disabled = true;

            signupButton.textContent =
                "Creating account...";


            try {

                const users =
                    getUsers();


                const existing =
                    users.find(
                        user =>
                            user.email ===
                            validation.email
                    );


                if (existing) {

                    const emailError =
                        document.getElementById(
                            "signupEmailError"
                        );


                    setError(
                        signupEmail,
                        emailError,
                        "An account with this email already exists."
                    );

                    return;
                }


                const passwordHash =
                    await hashPassword(
                        validation.password
                    );


                const newUser = {

                    id:
                        crypto.randomUUID
                            ? crypto.randomUUID()
                            : Date.now().toString(),

                    firstName:
                        validation.firstName,

                    lastName:
                        validation.lastName,

                    email:
                        validation.email,

                    passwordHash:

                        passwordHash,

                    createdAt:
                        new Date().toISOString()

                };


                users.push(
                    newUser
                );


                saveUsers(
                    users
                );


                const token =
                    await createJWT(
                        newUser
                    );


                storeSession(
                    token,
                    newUser
                );


                /* Initialize demo dashboard data */

                if (
                    !localStorage.getItem(
                        STORAGE.STATS
                    )
                ) {

                    localStorage.setItem(
                        STORAGE.STATS,
                        JSON.stringify({
                            totalFootprint: 18.6,
                            receipts: 24,
                            trackedDays: 8,
                            previousMonth: 21.1
                        })
                    );
                }


                showToast(
                    "Account created successfully."
                );


                setTimeout(() => {

                    window.location.replace(
                        "../Dashboard/Dashboard.html"
                    );

                }, 700);


            } catch (error) {

                console.error(
                    "Signup error:",
                    error
                );

                showToast(
                    "Unable to create account. Please try again."
                );


            } finally {

                signupButton.disabled = false;

                signupButton.textContent =
                    "Create Account";
            }
        }
    );


    /* =========================================================
       INITIAL STATE
    ========================================================= */

    showLogin();

});