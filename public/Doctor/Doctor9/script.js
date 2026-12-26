const navLinks = document.querySelectorAll(".nav-link");

const signOutBtn = document.querySelector(".sign-out");

const notification = document.querySelector(".notification");

const backBtn = document.querySelector(".back-btn");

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

notification.addEventListener("click", function() {

    alert("You have 3 notifications.");

});


backBtn.addEventListener("click", function() {

    alert("Returning to Interaction Checker.");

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
    "MediGuard No Matching Rule page loaded successfully!"
);