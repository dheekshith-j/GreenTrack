import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
    getFirestore,
    collection,
    doc,
    getDoc,
    setDoc,
    addDoc,
    deleteDoc,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAnFycA5cClwY7LSAlhC9dhYozEsMXhY2M",
    authDomain: "greentrack-03.firebaseapp.com",
    projectId: "greentrack-03",
    storageBucket: "greentrack-03.firebasestorage.app",
    messagingSenderId: "278533944889",
    appId: "1:278533944889:web:d1da02b61a5e73c13fbfe8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let selectedTree = null;
let trees = [];
let maintenanceRecords = [];
let currentUser = null;

// Initial sample tree information
const initialTrees = [
    {
        id: "TREE001",
        name: "Neem",
        location: "College Campus",
        status: "Healthy"
    },
    {
        id: "TREE002",
        name: "Mango",
        location: "College Campus",
        status: "Healthy"
    },
    {
        id: "TREE003",
        name: "Banyan",
        location: "College Campus",
        status: "Needs Attention"
    },
    {
        id: "TREE004",
        name: "Ashoka",
        location: "College Campus",
        status: "Healthy"
    }
];

// Create initial tree documents if they don't exist
async function ensureTreeDocuments() {
    for (const tree of initialTrees) {
        const treeRef = doc(db, "trees", tree.id);
        const treeSnapshot = await getDoc(treeRef);

        if (!treeSnapshot.exists()) {
            await setDoc(treeRef, tree);
        }
    }
}

// Migrate old browser records to Firebase once
async function migrateOldRecords() {
    if (localStorage.getItem("greenTrackMigrated")) {
        return;
    }

    const oldRecords =
        JSON.parse(localStorage.getItem("maintenanceRecords")) || [];

    for (const record of oldRecords) {
        await addDoc(collection(db, "maintenanceRecords"), {
            treeID: record.treeID,
            height: record.height,
            watering: record.watering,
            health: record.health,
            observations: record.observations || "",
            date: record.date || new Date().toLocaleDateString(),
            createdAt: serverTimestamp()
        });
    }

    localStorage.setItem("greenTrackMigrated", "true");
}

// Get latest tree health status
function getTreeStatus(tree) {
    const records = maintenanceRecords.filter(
        record => record.treeID === tree.id
    );

    return records.length > 0
        ? records[records.length - 1].health
        : tree.status;
}

// Open a tree profile
function openTreeProfile(tree) {
    selectedTree = tree;

    document.getElementById("treeProfile").style.display = "block";

    document.getElementById("profileName").innerText = tree.name;
    document.getElementById("profileID").innerText = "ID: " + tree.id;

    document.getElementById("profileLocation").innerText =
        "Location: " + tree.location;

    document.getElementById("profileStatus").innerText =
        "Status: " + getTreeStatus(tree);

    document.getElementById("updateMessage").innerText = "";

    document.getElementById("maintenanceForm").style.display =
        currentUser ? "block" : "none";

    renderMaintenanceHistory();

    document.getElementById("treeProfile").scrollIntoView({
        behavior: "smooth"
    });
}

// Display tree cards and QR codes
function displayTrees() {
    const treeList = document.getElementById("treeList");

    treeList.innerHTML = "";

    if (trees.length === 0) {
        treeList.innerText = "No tree information available yet.";
        return;
    }

    trees.forEach(tree => {
        const card = document.createElement("div");

        card.className = "card";
        card.style.cursor = "pointer";

        card.innerHTML = `
            <h3>${tree.name}</h3>
            <p>ID: ${tree.id}</p>
            <p>Location: ${tree.location}</p>
            <p>Status: ${getTreeStatus(tree)}</p>

            <hr>

            <h4>Scan to View Tree Profile</h4>

            <div id="qr-${tree.id}" style="
                display:flex;
                justify-content:center;
                margin:15px 0;
            "></div>

            <p style="text-align:center;">
                QR Code: ${tree.id}
            </p>
        `;

        card.onclick = function () {
            openTreeProfile(tree);
        };

        treeList.appendChild(card);

        const qrContainer = document.getElementById("qr-" + tree.id);

        // Always use the live GitHub Pages URL
        const profileURL =
            "https://dheekshith-j.github.io/GreenTrack/" +
            "#tree=" + encodeURIComponent(tree.id);

        if (window.QRCode) {
            new window.QRCode(qrContainer, {
                text: profileURL,
                width: 120,
                height: 120,
                correctLevel: window.QRCode.CorrectLevel.H
            });
        } else {
            qrContainer.innerText = "QR library unavailable";
        }
    });
}

// Update dashboard
function updateDashboard() {
    let healthy = 0;
    let attention = 0;

    trees.forEach(tree => {
        if (getTreeStatus(tree) === "Healthy") {
            healthy++;
        } else {
            attention++;
        }
    });

    document.getElementById("totalTrees").innerText = trees.length;
    document.getElementById("healthyTrees").innerText = healthy;
    document.getElementById("attentionTrees").innerText = attention;
}

// Save maintenance update to Firebase
async function saveUpdate() {
    if (!currentUser) {
        alert("Please log in as a caretaker first!");
        return;
    }

    if (!selectedTree) {
        alert("Please select a tree first!");
        return;
    }

    const height = document.getElementById("treeHeight").value;
    const watering = document.getElementById("watering").value;
    const health = document.getElementById("health").value;

    const observations =
        document.getElementById("observations").value.trim();

    if (height === "" || Number(height) <= 0) {
        alert("Please enter a valid tree height!");
        return;
    }

    const saveButton = document.getElementById("saveButton");

    saveButton.disabled = true;
    saveButton.innerText = "Saving...";

    try {
        const record = {
            treeID: selectedTree.id,
            height: height,
            watering: watering,
            health: health,
            observations: observations,
            date: new Date().toLocaleDateString(),
            createdAt: serverTimestamp()
        };

        await addDoc(
            collection(db, "maintenanceRecords"),
            record
        );

        await setDoc(
            doc(db, "trees", selectedTree.id),
            { status: health },
            { merge: true }
        );

        document.getElementById("updateMessage").innerText =
            "Maintenance update saved successfully!";

        document.getElementById("updateMessage").style.color = "green";

        document.getElementById("treeHeight").value = "";
        document.getElementById("observations").value = "";

    } catch (error) {
        console.error(error);

        document.getElementById("updateMessage").innerText =
            "Unable to save update. Please try again.";
    } finally {
        saveButton.disabled = false;
        saveButton.innerText = "Save Update";
    }
}

// Display maintenance history
function renderMaintenanceHistory() {
    const history = document.getElementById("maintenanceHistory");

    history.innerHTML = "";

    if (!selectedTree) return;

    const records = maintenanceRecords.filter(
        record => record.treeID === selectedTree.id
    );

    if (records.length === 0) {
        history.innerText = "No maintenance records yet.";
        return;
    }

    records.forEach(record => {
        const entry = document.createElement("div");
        entry.className = "card";

        const details = document.createElement("p");

        details.innerText =
            "Date: " + record.date +
            "\nHeight: " + record.height + " cm" +
            "\nWatering: " + record.watering +
            "\nHealth: " + record.health +
            "\nObservation: " +
            (record.observations || "None");

        entry.appendChild(details);

        // Delete button for caretakers
        if (currentUser) {
            const deleteButton = document.createElement("button");

            deleteButton.className = "delete-record-button";
            deleteButton.innerText = "Delete Record";

            deleteButton.onclick = function (event) {
                event.stopPropagation();
                deleteMaintenanceRecord(record.id);
            };

            entry.appendChild(deleteButton);
        }

        history.appendChild(entry);
    });
}

// Delete maintenance record
async function deleteMaintenanceRecord(recordId) {
    if (!currentUser) {
        alert("Only caretakers can delete records.");
        return;
    }

    const confirmDelete = confirm(
        "Are you sure you want to delete this maintenance record?"
    );

    if (!confirmDelete) return;

    try {
        await deleteDoc(
            doc(db, "maintenanceRecords", recordId)
        );

        alert("Maintenance record deleted successfully!");

    } catch (error) {
        console.error(error);

        alert("Unable to delete the record. Please try again.");
    }
}

// Caretaker login
async function login() {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const message = document.getElementById("authMessage");

    if (!email || !password) {
        message.innerText = "Enter your email and password.";
        return;
    }

    try {
        message.innerText = "Logging in...";

        await signInWithEmailAndPassword(auth, email, password);

        message.innerText = "Login successful!";

    } catch (error) {
        console.error(error);

        message.innerText =
            "Login failed. Check your email and password.";
    }
}

// Caretaker logout
async function logout() {
    try {
        await signOut(auth);

        document.getElementById("authMessage").innerText =
            "You have logged out.";

    } catch (error) {
        console.error(error);
    }
}

// Monitor login status
onAuthStateChanged(auth, async user => {
    currentUser = user;

    const loginButton = document.getElementById("loginButton");
    const logoutButton = document.getElementById("logoutButton");
    const loginEmail = document.getElementById("loginEmail");
    const loginPassword = document.getElementById("loginPassword");
    const authMessage = document.getElementById("authMessage");

    if (user) {
        loginButton.style.display = "none";
        logoutButton.style.display = "inline-block";

        loginEmail.style.display = "none";
        loginPassword.style.display = "none";

        authMessage.innerText =
            "Logged in as caretaker: " + user.email;

        try {
            await ensureTreeDocuments();
            await migrateOldRecords();

        } catch (error) {
            console.error(error);

            authMessage.innerText =
                "Login succeeded, but setup failed. Check database permissions.";
        }

    } else {
        loginButton.style.display = "inline-block";
        logoutButton.style.display = "none";

        loginEmail.style.display = "inline-block";
        loginPassword.style.display = "inline-block";

        authMessage.innerText =
            "Visitors can view tree information without logging in.";

        document.getElementById("maintenanceForm").style.display = "none";
    }

    if (selectedTree) {
        document.getElementById("maintenanceForm").style.display =
            user ? "block" : "none";

        renderMaintenanceHistory();
    }
});

// Listen for shared tree data
onSnapshot(collection(db, "trees"), snapshot => {
    trees = snapshot.docs.map(item => ({
        ...item.data(),
        id: item.id
    }));

    trees.sort((a, b) => a.id.localeCompare(b.id));

    displayTrees();
    updateDashboard();
    openProfileFromQR();

    if (selectedTree) {
        const updatedTree = trees.find(
            tree => tree.id === selectedTree.id
        );

        if (updatedTree) {
            selectedTree = updatedTree;

            document.getElementById("profileStatus").innerText =
                "Status: " + getTreeStatus(updatedTree);
        }
    }

}, error => {
    console.error(error);

    document.getElementById("treeList").innerText =
        "Unable to load tree information.";
});

// Listen for shared maintenance records
onSnapshot(collection(db, "maintenanceRecords"), snapshot => {
    maintenanceRecords = snapshot.docs.map(item => ({
        ...item.data(),
        id: item.id
    }));

    maintenanceRecords.sort((a, b) => {
        const timeA = a.createdAt?.toMillis?.() || 0;
        const timeB = b.createdAt?.toMillis?.() || 0;

        return timeA - timeB;
    });

    updateDashboard();
    displayTrees();
    renderMaintenanceHistory();

    if (selectedTree) {
        document.getElementById("profileStatus").innerText =
            "Status: " + getTreeStatus(selectedTree);
    }

}, error => {
    console.error(error);

    document.getElementById("maintenanceHistory").innerText =
        "Unable to load maintenance history.";
});

// Close profile
function closeProfile() {
    document.getElementById("treeProfile").style.display = "none";

    selectedTree = null;

    history.replaceState(
        null,
        "",
        window.location.href.split("#")[0]
    );
}

// Get Started button
function showMessage() {
    document.getElementById("trees").scrollIntoView({
        behavior: "smooth"
    });
}

// Open tree profile from QR code
function openProfileFromQR() {
    const match = window.location.hash.match(/^#tree=(.+)$/);

    if (!match) return;

    const treeID = decodeURIComponent(match[1]);

    const tree = trees.find(item => item.id === treeID);

    if (tree) {
        openTreeProfile(tree);
    }
}

// Make functions available to HTML
window.showMessage = showMessage;
window.closeProfile = closeProfile;

// Connect buttons
document.getElementById("loginButton").addEventListener("click", login);
document.getElementById("logoutButton").addEventListener("click", logout);
document.getElementById("saveButton").addEventListener("click", saveUpdate);

// Support QR code navigation
window.addEventListener("hashchange", openProfileFromQR);