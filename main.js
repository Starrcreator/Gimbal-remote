let myPeerInstance = null;
let networkConnection = null;
let cameraMediaStream = null;

// HONOR PHONE: Starts the camera and creates a unique signal room ID
function initHost() {
    document.getElementById('setup-screen').classList.add('hidden');
    document.getElementById('host-screen').classList.remove('hidden');

    myPeerInstance = new Peer();

    myPeerInstance.on('open', (id) => {
        document.getElementById('my-id').innerText = id;
    });

    // Request access to the back camera lens
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
        .then((stream) => {
            cameraMediaStream = stream;
            document.getElementById('camera-preview').srcObject = stream;
        })
        .catch((err) => {
            alert("Camera access denied or unavailable: " + err);
        });

    // Answer incoming video stream requests from the Sony phone
    myPeerInstance.on('call', (incomingCall) => {
        incomingCall.answer(cameraMediaStream);
    });

    // Listen for incoming directional movement commands
    myPeerInstance.on('connection', (conn) => {
        networkConnection = conn;
        networkConnection.on('data', (command) => {
            console.log("Moving Gimbal: ", command);
            // Commands come here ('UP', 'DOWN', 'LEFT', 'RIGHT')
        });
    });
}

// GIMBAL BLUETOOTH SYNC
async function connectGimbalHardware() {
    try {
        // Tells the browser to scan for devices starting with the name "Osmo"
        const device = await navigator.bluetooth.requestDevice({
            filters: [{ namePrefix: 'Osmo' }],
            optionalServices: ['generic_access']
        });
        alert("Successfully paired with: " + device.name);
    } catch (error) {
        alert("Bluetooth connection failed: " + error.message);
    }
}

// SONY PHONE: Prepares the phone to receive remote visual streams
function initController() {
    document.getElementById('setup-screen').classList.add('hidden');
    document.getElementById('controller-screen').classList.remove('hidden');
    myPeerInstance = new Peer();
}

// Links the Sony phone to the Honor phone using the ID code
function connectToCameraPhone() {
    const targetRoomId = document.getElementById('join-id').value;

    if (!targetRoomId) {
        alert("Please paste the ID code first!");
        return;
    }

    // 1. Establish data link for joystick buttons
    networkConnection = myPeerInstance.connect(targetRoomId);

    // 2. Establish video stream link
    const videoCall = myPeerInstance.call(targetRoomId, null);
    videoCall.on('stream', (incomingVideoStream) => {
        document.getElementById('remote-view').srcObject = incomingVideoStream;
    });
}

// Sends button commands instantly to the host phone
function sendGimbalCommand(direction) {
    if (networkConnection && networkConnection.open) {
        networkConnection.send(direction);
    } else {
        alert("Not connected to the camera phone yet!");
    }
}
