// =====================================================
// HISTORY JAVASCRIPT
// =====================================================


// =====================================================
// GET ELEMENTS
// =====================================================

const searchInput =
    document.getElementById("searchInput");

const searchButton =
    document.getElementById("searchButton");

const receipts =
    document.querySelectorAll(".receipt-row");


// =====================================================
// SEARCH RECEIPTS
// =====================================================

function searchReceipts() {

    const searchText =
        searchInput.value
            .toLowerCase()
            .trim();


    receipts.forEach(function (receipt) {

        const receiptName =
            receipt
                .querySelector(".receipt-name")
                .textContent
                .toLowerCase();


        if (receiptName.includes(searchText)) {

            receipt.style.display = "grid";

        } else {

            receipt.style.display = "none";

        }

    });

}


// =====================================================
// SEARCH BUTTON
// =====================================================

searchButton.addEventListener(
    "click",
    searchReceipts
);


// =====================================================
// LIVE SEARCH
// =====================================================

searchInput.addEventListener(
    "keyup",
    searchReceipts
);


// =====================================================
// VIEW DETAILS BUTTONS
// =====================================================

const detailButtons =
    document.querySelectorAll(".details-btn");

detailButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        const receipt =
            button.closest(".receipt-row");

        const receiptName =
            receipt
                .querySelector(".receipt-name")
                .textContent;

        alert(
            "Details for: " + receiptName
        );

    });

});


console.log("History page loaded successfully.");