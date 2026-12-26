const navLinks = document.querySelectorAll(".nav-link");

const openPatientsBtn = document.querySelector(".open-patients-btn");

const patientsSection = document.querySelector(".patients-section");

const interactionBtn = document.querySelector(".interaction-btn");

const signOutBtn = document.querySelector(".sign-out");

const notification = document.querySelector(".notification");


navLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        navLinks.forEach(function(item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

        const pageName = link.textContent.trim();

        console.log("Selected page:", pageName);

    });

});


openPatientsBtn.addEventListener("click", function() {

    patientsSection.scrollIntoView({
        behavior: "smooth"
    });

});


const recordButtons = document.querySelectorAll(".record-btn");

recordButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        const patientRow = button.closest(".patient-row");

        const patientName = patientRow.querySelector(
            ".patient-info h4"
        ).textContent;

        alert("Opening patient record: " + patientName);

    });

});


const reviewBtn = document.querySelector(".review-btn");

reviewBtn.addEventListener("click", function() {

    const confirmRequest = confirm(
        "Do you want to review Salma Youssef's request?"
    );

    if (confirmRequest) {

        alert("Request review is a demo feature.");

    }

});


interactionBtn.addEventListener("click", function() {

    alert(
        "The interaction checker is a demonstration only. " +
        "Any medication interaction result requires clinical review."
    );

});


notification.addEventListener("click", function() {

    alert("You have 3 notifications.");

});

signOutBtn.addEventListener("click", function() {

    const confirmSignOut = confirm(
        "Are you sure you want to sign out?"
    );

    if (confirmSignOut) {

        alert("Sign out is a demo feature.");

    }

});

console.log("MediGuard Doctor Dashboard loaded successfully!");