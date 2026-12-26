const navLinks = document.querySelectorAll(".nav-link");

const markAllReadBtn = document.getElementById("markAllRead");

const notificationRows = document.querySelectorAll(".notification-row");

const newCount = document.getElementById("newCount");

const sidebarCount = document.getElementById("sidebarCount");

const notification = document.querySelector(".notification");

const signOutBtn = document.querySelector(".sign-out");

const settingsBtn = document.getElementById("settingsBtn");

const accessToggle = document.getElementById("accessToggle");

const interactionToggle = document.getElementById("interactionToggle");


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

markAllReadBtn.addEventListener("click", function() {

    notificationRows.forEach(function(row) {

        row.classList.remove("unread");

        row.classList.add("read");

    });

    newCount.textContent = "● 0 NEW";

    sidebarCount.style.display = "none";

    const notificationBadge = notification.querySelector("span");

    notificationBadge.style.display = "none";

    alert("All notifications have been marked as read.");

});


const reviewBtn = document.querySelector(".review-btn");

reviewBtn.addEventListener("click", function() {

    alert(
        "Opening follow request from Salma Youssef."
    );

});

const openButtons = document.querySelectorAll(".open-btn");

openButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        const notificationRow = button.closest(".notification-row");

        const title = notificationRow.querySelector(
            ".notification-info h4"
        ).textContent;

        alert("Opening notification: " + title);

    });

});


accessToggle.addEventListener("change", function() {

    if (accessToggle.checked) {

        console.log("Access requests notifications enabled.");

    } else {

        console.log("Access requests notifications disabled.");

    }

});


interactionToggle.addEventListener("change", function() {

    if (interactionToggle.checked) {

        console.log("Interaction alerts enabled.");

    } else {

        console.log("Interaction alerts disabled.");

    }

});

settingsBtn.addEventListener("click", function() {

    alert(
        "Your notification preferences are displayed above."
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
 localStorage.removeItem('token');
location.href = '/signin.html';

    }

});


console.log(
    "MediGuard Notifications page loaded successfully!"
);