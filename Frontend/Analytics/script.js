// =====================================================
// ANALYTICS JAVASCRIPT
// =====================================================


// =====================================================
// CHART DATA
// =====================================================

const emissionData = {

    labels: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun"
    ],

    values: [
        41,
        37,
        44,
        35,
        31,
        27
    ]

};


// =====================================================
// CANVAS
// =====================================================

const canvas =
    document.getElementById("carbonChart");


// =====================================================
// CREATE INITIAL LINE CHART
// =====================================================

let carbonChart =
    createLineChart();


// =====================================================
// LINE CHART
// =====================================================

function createLineChart() {

    return new Chart(canvas, {

        type: "line",

        data: {

            labels: emissionData.labels,

            datasets: [{

                label: "CO₂ Emissions (kg)",

                data: emissionData.values,

                borderWidth: 3,

                tension: 0.4,

                fill: true

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                y: {

                    beginAtZero: true

                }

            }

        }

    });

}


// =====================================================
// BAR CHART
// =====================================================

function createBarChart() {

    return new Chart(canvas, {

        type: "bar",

        data: {

            labels: emissionData.labels,

            datasets: [{

                label: "CO₂ Emissions (kg)",

                data: emissionData.values,

                borderWidth: 1

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                y: {

                    beginAtZero: true

                }

            }

        }

    });

}


// =====================================================
// PIE CHART
// =====================================================

function createPieChart() {

    return new Chart(canvas, {

        type: "pie",

        data: {

            labels: [
                "Food",
                "Transport",
                "Electronics"
            ],

            datasets: [{

                data: [
                    45,
                    30,
                    25
                ],

                borderWidth: 2

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false

        }

    });

}


// =====================================================
// SWITCH CHART
// =====================================================

function changeChart(type, button) {

    // Remove existing chart

    carbonChart.destroy();


    // Remove active button

    document
        .querySelectorAll(".chart-btn")
        .forEach(function (btn) {

            btn.classList.remove("active");

        });


    // Activate selected button

    button.classList.add("active");


    // Create selected chart

    if (type === "bar") {

        carbonChart =
            createBarChart();

    }

    else if (type === "pie") {

        carbonChart =
            createPieChart();

    }

    else {

        carbonChart =
            createLineChart();

    }

}