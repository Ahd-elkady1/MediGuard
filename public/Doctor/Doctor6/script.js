const navLinks = document.querySelectorAll(".nav-link");

const checkerForm = document.getElementById("checkerForm");

const patientInput = document.getElementById("patient");

const firstMedication = document.getElementById(
    "firstMedication"
);

const secondMedication = document.getElementById(
    "secondMedication"
);

const resultMessage = document.getElementById(
    "resultMessage"
);

const notification = document.querySelector(".notification");

const signOutBtn = document.querySelector(".sign-out");

const openPrescriptionsBtn = document.querySelector(
    ".open-prescriptions-btn"
);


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


checkerForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const patient = patientInput.value;

    const medicineOne = firstMedication.value;

    const medicineTwo = secondMedication.value;


    if (medicineTwo === "") {

        alert("Please choose the second medication.");

        return;

    }

    if (medicineOne === medicineTwo) {

        alert(
            "Please choose two different medications."
        );

        return;

    }


    resultMessage.className = "result-message show warning";

    resultMessage.innerHTML =

        "<strong>Comparison submitted successfully.</strong><br><br>" +

        "Patient: " + patient + "<br>" +

        "First medication: " + medicineOne + "<br>" +

        "Second medication: " + medicineTwo + "<br><br>" +

        "This is a demonstration only. No real drug interaction " +

        "database was checked. Clinical review is required.";

    console.log("Medication comparison submitted.");

});


notification.addEventListener("click", function() {

    alert("You have 3 notifications.");

});


openPrescriptionsBtn.addEventListener("click", function() {

    alert(
        "Opening prescriptions page. This is a demo feature."
    );

});


signOutBtn.addEventListener("click", function() {

    const confirmSignOut = confirm(
        "Are you sure you want to sign out?"
    );

    if (confirmSignOut) {

      
localStorage.removeItem('token');
location.href = '/signin.html';
    }

});


console.log(
    "MediGuard Drug Interaction Checker loaded successfully!"
);