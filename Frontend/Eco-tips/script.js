// =====================================================
// ECO TIPS JAVASCRIPT
// =====================================================


// =====================================================
// WEEKLY ECO CHALLENGE
// =====================================================

const challengeButton =
    document.getElementById("challengeButton");

const challengeMessage =
    document.getElementById("challengeMessage");


if (challengeButton) {

    challengeButton.addEventListener("click", function () {

        // Change button text
        challengeButton.textContent =
            "Challenge Accepted ✓";


        // Add accepted style
        challengeButton.classList.add("accepted");


        // Display success message
        challengeMessage.textContent =
            "Great! Your weekly eco challenge has started.";


        // Prevent repeated clicks
        challengeButton.disabled = true;

    });

}


// =====================================================
// TIP ITEM INTERACTION
// =====================================================

const tipItems =
    document.querySelectorAll(".tip-item");


tipItems.forEach(function (tip) {

    tip.addEventListener("click", function () {

        // Toggle selected state
        tip.classList.toggle("selected");

    });

});


// =====================================================
// PAGE LOAD
// =====================================================

console.log("Eco Tips page loaded successfully.");


// Display the available tips in the console

tipItems.forEach(function (tip, index) {

    const tipText =
        tip.querySelector("p");

    if (tipText) {

        console.log(
            "Eco Tip " +
            (index + 1) +
            ": " +
            tipText.textContent.trim()
        );

    }

});