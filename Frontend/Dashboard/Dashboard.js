/* =========================================================
   CARBONTRACK — DASHBOARD JS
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
            "carbonTrackStats"

    };


    const JWT_SECRET =
        "carbontrack-demo-secret";


    /* =========================================================
       AUTHENTICATION
    ========================================================= */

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


            const unsignedToken =
                `${parts[0]}.${parts[1]}`;


            const expectedSignature =
                await createSignature(
                    unsignedToken,
                    JWT_SECRET
                );


            if (
                expectedSignature !==
                parts[2]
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


            const data =
                JSON.parse(
                    atob(payload)
                );


            const now =
                Math.floor(
                    Date.now() / 1000
                );


            return (
                typeof data.exp === "number" &&
                data.exp > now
            );


        } catch (error) {

            console.error(
                "Token verification failed:",
                error
            );

            return false;
        }
    }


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
                        String.fromCharCode(
                            byte
                        );
                }
            );


        return btoa(binary)
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/g, "");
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

    const welcomeHeading =
        document.getElementById(
            "welcomeHeading"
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

    const monthlyChange =
        document.getElementById(
            "monthlyChange"
        );

    const trackedDaysLabel =
        document.getElementById(
            "trackedDaysLabel"
        );

    const daysTracked =
        document.getElementById(
            "daysTracked"
        );

    const improvement =
        document.getElementById(
            "improvement"
        );

    const goalCurrent =
        document.getElementById(
            "goalCurrent"
        );

    const goalRemaining =
        document.getElementById(
            "goalRemaining"
        );

    const goalFill =
        document.getElementById(
            "goalFill"
        );

    const goalDetailsButton =
        document.getElementById(
            "goalDetailsButton"
        );

    const logoutButton =
        document.getElementById(
            "logoutButton"
        );


    const chartLine =
        document.getElementById(
            "chartLine"
        );

    const chartArea =
        document.getElementById(
            "chartArea"
        );

    const chartDots =
        document.getElementById(
            "chartDots"
        );

    const xLabels =
        document.getElementById(
            "xLabels"
        );

    const chartTooltip =
        document.getElementById(
            "chartTooltip"
        );

    const chartDescription =
        document.getElementById(
            "chartDescription"
        );


    /* =========================================================
       USER
    ========================================================= */

    const currentUser =
        JSON.parse(user);


    welcomeHeading.textContent =
        `Welcome back, ${
            currentUser.firstName || "there"
        }`;


    /* =========================================================
       DEMO STATS
    ========================================================= */

    function getStats() {

        try {

            const saved =
                localStorage.getItem(
                    STORAGE.STATS
                );


            if (saved) {

                return JSON.parse(
                    saved
                );
            }


        } catch (error) {

            console.warn(
                "Unable to read stats:",
                error
            );
        }


        const defaults = {

            totalFootprint: 18.6,

            receipts: 24,

            trackedDays: 8,

            previousMonth: 21.1

        };


        localStorage.setItem(
            STORAGE.STATS,
            JSON.stringify(defaults)
        );


        return defaults;
    }


    const stats =
        getStats();


    /* =========================================================
       RENDER STATS
    ========================================================= */

    function renderStats() {

        const average =
            stats.receipts > 0
                ? stats.totalFootprint /
                    stats.receipts
                : 0;


        const reduction =
            stats.previousMonth > 0
                ? (
                    (
                        stats.previousMonth -
                        stats.totalFootprint
                    ) /
                    stats.previousMonth
                ) * 100
                : 0;


        totalFootprint.textContent =
            `${stats.totalFootprint.toFixed(1)} kg`;


        receiptCount.textContent =
            stats.receipts;


        averageFootprint.textContent =
            `${average.toFixed(2)} kg`;


        monthlyChange.textContent =
            `${reduction >= 0 ? "↓" : "↑"} ${
                Math.abs(reduction).toFixed(0)
            }% vs last month`;


        trackedDaysLabel.textContent =
            `Across ${
                stats.trackedDays
            } shopping days`;


        daysTracked.textContent =
            stats.trackedDays;


        improvement.textContent =
            `${Math.max(
                0,
                reduction
            ).toFixed(0)}%`;


        /* Monthly goal */

        const target =
            25;


        const percentage =
            Math.min(
                100,
                (stats.totalFootprint /
                    target) *
                    100
            );


        const remaining =
            Math.max(
                0,
                target -
                stats.totalFootprint
            );


        goalCurrent.textContent =
            stats.totalFootprint.toFixed(1);


        goalRemaining.textContent =
            `${remaining.toFixed(1)} kg`;


        goalFill.style.width =
            `${percentage}%`;
    }


    renderStats();


    /* =========================================================
       TOAST
    ========================================================= */

    function showToast(message) {

        const toast =
            document.getElementById(
                "toast"
            );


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
                2200
            );
    }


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


    /* =========================================================
       GOAL
    ========================================================= */

    goalDetailsButton.addEventListener(
        "click",
        () => {

            showToast(
                "Goal details will be connected later."
            );
        }
    );


    /* =========================================================
       CHART
    ========================================================= */

    const datasets = {

        7: {

            labels: [
                "18 Sep",
                "19 Sep",
                "20 Sep",
                "21 Sep",
                "22 Sep",
                "23 Sep",
                "24 Sep"
            ],

            values: [
                1.1,
                1.7,
                1.3,
                2.2,
                1.6,
                2.8,
                1.9
            ]
        },


        30: {

            labels: [
                "W1",
                "W2",
                "W3",
                "W4"
            ],

            values: [
                4.1,
                5.2,
                3.9,
                5.4
            ]
        },


        90: {

            labels: [
                "Jul",
                "Aug",
                "Sep"
            ],

            values: [
                23.8,
                21.1,
                18.6
            ]
        }

    };


    function renderChart(range) {

        const dataset =
            datasets[range];


        if (!dataset) {
            return;
        }


        const values =
            dataset.values;


        const labels =
            dataset.labels;


        const width = 900;

        const height = 330;

        const left = 55;

        const right = 25;

        const top = 45;

        const bottom = 45;


        const chartWidth =
            width -
            left -
            right;


        const chartHeight =
            height -
            top -
            bottom;


        const maxValue =
            Math.max(
                ...values
            );


        const points =
            values.map(
                (value, index) => {

                    const x =
                        values.length === 1
                            ? left +
                                chartWidth /
                                    2
                            : left +
                                (
                                    index /
                                    (
                                        values.length -
                                        1
                                    )
                                ) *
                                chartWidth;


                    const ratio =
                        value /
                        Math.max(
                            maxValue,
                            1
                        );


                    const y =
                        top +
                        chartHeight -
                        ratio *
                        chartHeight;


                    return {
                        x,
                        y,
                        value,
                        label:
                            labels[index]
                    };
                }
            );


        chartLine.setAttribute(
            "points",
            points
                .map(
                    point =>
                        `${point.x},${point.y}`
                )
                .join(" ")
        );


        chartArea.setAttribute(
            "d",
            [
                `M ${points[0].x} ${height - bottom}`,

                ...points.map(
                    point =>
                        `L ${point.x} ${point.y}`
                ),

                `L ${
                    points[
                        points.length - 1
                    ].x
                } ${height - bottom}`,

                "Z"
            ].join(" ")
        );


        chartDots.innerHTML = "";

        xLabels.innerHTML = "";


        points.forEach(
            point => {

                const dot =
                    document.createElementNS(
                        "http://www.w3.org/2000/svg",
                        "circle"
                    );


                dot.setAttribute(
                    "cx",
                    point.x
                );

                dot.setAttribute(
                    "cy",
                    point.y
                );

                dot.setAttribute(
                    "r",
                    "5"
                );

                dot.setAttribute(
                    "class",
                    "chart-dot"
                );


                dot.addEventListener(
                    "mouseenter",
                    event => {

                        chartTooltip.textContent =
                            `${point.label} • ${
                                point.value.toFixed(1)
                            } kg CO₂e`;


                        chartTooltip.style.display =
                            "block";


                        positionTooltip(
                            event
                        );
                    }
                );


                dot.addEventListener(
                    "mousemove",
                    positionTooltip
                );


                dot.addEventListener(
                    "mouseleave",
                    () => {

                        chartTooltip.style.display =
                            "none";
                    }
                );


                chartDots.appendChild(
                    dot
                );


                const label =
                    document.createElementNS(
                        "http://www.w3.org/2000/svg",
                        "text"
                    );


                label.setAttribute(
                    "x",
                    point.x
                );

                label.setAttribute(
                    "y",
                    height - 12
                );

                label.setAttribute(
                    "text-anchor",
                    "middle"
                );

                label.setAttribute(
                    "class",
                    "x-label"
                );

                label.textContent =
                    point.label;


                xLabels.appendChild(
                    label
                );
            }
        );


        if (range === "7") {

            chartDescription.textContent =
                "Your estimated emissions across the last 7 days.";

        } else if (range === "30") {

            chartDescription.textContent =
                "Your estimated emissions summarized across the last 30 days.";

        } else {

            chartDescription.textContent =
                "Your estimated emissions summarized across the last 90 days.";
        }
    }


    function positionTooltip(event) {

        const rect =
            chartTooltip.parentElement
                .getBoundingClientRect();


        chartTooltip.style.left =
            `${event.clientX - rect.left}px`;


        chartTooltip.style.top =
            `${event.clientY - rect.top}px`;
    }


    document
        .querySelectorAll(".chart-btn")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    document
                        .querySelectorAll(
                            ".chart-btn"
                        )
                        .forEach(
                            item =>
                                item.classList.remove(
                                    "active"
                                )
                        );


                    button.classList.add(
                        "active"
                    );


                    renderChart(
                        button.dataset.range
                    );
                }
            );
        });


    renderChart("7");

});