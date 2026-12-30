
let selectedTree = null;

let maintenanceRecords =
    JSON.parse(localStorage.getItem("maintenanceRecords")) || [];

const trees = [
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

// Get latest tree health status
function getTreeStatus(tree) {
    const records = maintenanceRecords.filter(
        record => record.treeID === tree.id
    );

    return records.length > 0
        ? records[records.length - 1].health
        : tree.status;
}

// Open a particular tree profile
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

    renderMaintenanceHistory();

    document.getElementById("treeProfile").scrollIntoView({
        behavior: "smooth"
    });
}

// Display tree cards and QR codes
function displayTrees() {
    const treeList = document.getElementById("treeList");

    treeList.innerHTML = "";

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

        // Generate unique QR code
        const qrContainer = document.getElementById("qr-" + tree.id);

        const profileURL =
            window.location.href.split("#")[0] +
            "#tree=" + encodeURIComponent(tree.id);

        if (typeof QRCode !== "undefined") {
            new QRCode(qrContainer, {
                text: profileURL,
                width: 120,
                height: 120,
                correctLevel: QRCode.CorrectLevel.H
            });
        } else {
            qrContainer.innerText = "QR library unavailable";
        }
    });
}

// Dashboard updates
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

// Save maintenance update
function saveUpdate() {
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

    const record = {
        treeID: selectedTree.id,
        height: height,
        watering: watering,
        health: health,
        observations: observations,
        date: new Date().toLocaleDateString()
    };

    maintenanceRecords.push(record);

    localStorage.setItem(
        "maintenanceRecords",
        JSON.stringify(maintenanceRecords)
    );

    selectedTree.status = health;

    renderMaintenanceHistory();
    displayTrees();
    updateDashboard();

    document.getElementById("profileStatus").innerText =
        "Status: " + health;

    document.getElementById("updateMessage").innerText =
        "Maintenance update saved successfully!";

    document.getElementById("updateMessage").style.color = "green";

    document.getElementById("treeHeight").value = "";
    document.getElementById("observations").value = "";
}

// Show maintenance history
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
        history.appendChild(entry);
    });
}

// Close profile
function closeProfile() {
    document.getElementById("treeProfile").style.display = "none";
    selectedTree = null;

    // Remove tree selection from URL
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

// Automatically open tree profile from QR code
function openProfileFromQR() {
    const match = window.location.hash.match(/^#tree=(.+)$/);

    if (!match) return;

    const treeID = decodeURIComponent(match[1]);

    const tree = trees.find(item => item.id === treeID);

    if (tree) {
        openTreeProfile(tree);
    }
}

// Initial page loading
displayTrees();
updateDashboard();
openProfileFromQR();

// Support browser back/forward navigation
window.addEventListener("hashchange", openProfileFromQR);
