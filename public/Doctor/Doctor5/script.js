const navLinks = document.querySelectorAll(".nav-link");

const prescriptionForm = document.getElementById(
    "prescriptionForm"
);

const patientInput = document.getElementById("patient");

const medicationInput = document.getElementById("medication");

const directionsInput = document.getElementById("directions");

const durationInput = document.getElementById("duration");

const summaryPatient = document.getElementById(
    "summaryPatient"
);

const cancelBtn = document.getElementById("cancelBtn");

const cancelTopBtn = document.querySelector(
    ".cancel-top-btn"
);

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


patientInput.addEventListener("change", function() {

    summaryPatient.textContent = patientInput.value;

});


prescriptionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const patientName = patientInput.value;

    const medication = medicationInput.value.trim();

    const directions = directionsInput.value.trim();

    const duration = durationInput.value.trim();


    if (
        patientName === "" ||
        medication === "" ||
        directions === "" ||
        duration === ""
    ) {

        alert("Please complete all prescription details.");

        return;

    }


    const confirmApproval = confirm(

        "Prescription details:\n\n" +

        "Patient: " + patientName + "\n" +

        "Medication: " + medication + "\n" +

        "Directions: " + directions + "\n" +

        "Duration: " + duration + "\n\n" +

        "This is a demo only. No prescription will be sent."

    );


    if (confirmApproval) {

        alert(
            "Demo only: No real interaction check or prescription approval was performed."
        );

    }

});

function cancelPrescription() {

    const confirmCancel = confirm(
        "Are you sure you want to cancel this prescription?"
    );

    if (confirmCancel) {

        prescriptionForm.reset();

        summaryPatient.textContent = patientInput.value;

        alert("Prescription form has been reset.");

    }

}


cancelBtn.addEventListener("click", cancelPrescription);

cancelTopBtn.addEventListener("click", cancelPrescription);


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


console.log(
    "MediGuard New Prescription page loaded successfully!"
);