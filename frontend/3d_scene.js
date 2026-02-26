// 3D Scene Logic - Global Classes
// Assumes THREE is loaded globally via CDN

// --- Bus Scene (Interior) ---
class BusScene {
    constructor(containerId, onSeatClick) {
        this.container = document.getElementById(containerId);
        if(!this.container) return;
        this.onSeatClick = onSeatClick;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.seats = [];
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.bookedSeats = [];
        this.init();
    }
    init() {
        const w = this.container.clientWidth || 300;
        const h = this.container.clientHeight || 200;
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xecf0f1); // Light grey interior background

        this.camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(w, h);
        this.container.innerHTML = ''; 
        this.container.appendChild(this.renderer.domElement);
        
        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.scene.add(ambientLight);
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
        dirLight.position.set(5, 10, 7.5);
        this.scene.add(dirLight);
        
        // Floor
        const floor = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x2c3e50 }));
        floor.position.y = -0.5;
        this.scene.add(floor);
        
        this.camera.position.set(0, 8, 8);
        this.camera.lookAt(0, 0, 0);
        
        this.renderer.domElement.addEventListener('click', (e) => this.onClick(e), false);
        this.animate();
    }
    createSeats(rows = 8, cols = 4) {
        if(!this.scene) return;
        this.seats.forEach(s => this.scene.remove(s));
        this.seats = [];
        
        const baseGeo = new THREE.BoxGeometry(0.6, 0.15, 0.6);
        const backGeo = new THREE.BoxGeometry(0.6, 0.8, 0.1);
        
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                let xOffset = (c >= 2) ? 0.6 : 0; 
                const group = new THREE.Group();
                const mat = new THREE.MeshStandardMaterial({ color: 0x27ae60 }); 
                
                const base = new THREE.Mesh(baseGeo, mat.clone());
                const back = new THREE.Mesh(backGeo, mat.clone());
                back.position.set(0, 0.4, -0.25);
                
                group.add(base); group.add(back);
                group.position.set((c - 1.5) * 1.0 + xOffset, 0, (r - 3.5) * 1.2);
                group.userData = { id: `${r+1}${String.fromCharCode(65+c)}`, status: 'available' };
                
                this.scene.add(group); this.seats.push(group);
            }
        }
    }
    updateSeatColor(group, color) { group.children.forEach(m => m.material.color.setHex(color)); }
    updateSeatStatus(bookedIds) {
        this.bookedSeats = bookedIds;
        this.seats.forEach(g => {
            if (bookedIds.includes(g.userData.id)) {
                this.updateSeatColor(g, 0xc0392b); g.userData.status = 'booked';
            } else if (g.userData.status !== 'selected') {
                this.updateSeatColor(g, 0x27ae60); g.userData.status = 'available';
            }
        });
    }
    onClick(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        
        const meshes = []; this.seats.forEach(g => meshes.push(...g.children));
        const intersects = this.raycaster.intersectObjects(meshes);
        
        if (intersects.length > 0) {
            const group = intersects[0].object.parent;
            if (group.userData.status === 'available') {
                this.seats.forEach(s => { if (s.userData.status === 'selected') { this.updateSeatColor(s, 0x27ae60); s.userData.status = 'available'; } });
                this.updateSeatColor(group, 0xf1c40f); group.userData.status = 'selected';
                this.onSeatClick(group.userData.id);
            } else if (group.userData.status === 'selected') {
                this.updateSeatColor(group, 0x27ae60); group.userData.status = 'available'; this.onSeatClick(null);
            }
        }
    }
    animate() { requestAnimationFrame(() => this.animate()); if(this.renderer) this.renderer.render(this.scene, this.camera); }
    resize() { 
        if(this.container && this.camera) { 
            const w = this.container.clientWidth;
            const h = this.container.clientHeight;
            this.camera.aspect = w / h; 
            this.camera.updateProjectionMatrix(); 
            this.renderer.setSize(w, h); 
        } 
    }
}

// --- Plane Scene (Exterior Flying) ---
class PlaneScene {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if(!this.container) return;
        
        const w = this.container.clientWidth || 300;
        const h = this.container.clientHeight || 200;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, w / h, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(w, h);
        this.container.innerHTML = '';
        this.container.appendChild(this.renderer.domElement);
        
        // Skybox/Fog
        this.scene.fog = new THREE.FogExp2(0xdfe6e9, 0.002);
        
        // Lighting
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.6);
        this.scene.add(hemiLight);
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(10, 10, 10);
        this.scene.add(dirLight);

        // Plane Group
        this.planeGroup = new THREE.Group();
        
        // Fuselage
        const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4, 32), new THREE.MeshStandardMaterial({ color: 0xecf0f1, roughness: 0.4 }));
        fuselage.rotation.z = Math.PI / 2;
        
        // Wings
        const mainWing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 6), new THREE.MeshStandardMaterial({ color: 0x3498db }));
        mainWing.position.x = 0.5;
        
        const tailWing = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 2.5), new THREE.MeshStandardMaterial({ color: 0x3498db }));
        tailWing.position.x = -1.6;
        
        const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.5, 0.1), new THREE.MeshStandardMaterial({ color: 0x2980b9 }));
        tailFin.position.set(-1.6, 0.75, 0);

        // Propeller
        this.propeller = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 0.2), new THREE.MeshStandardMaterial({ color: 0x2c3e50 }));
        this.propeller.position.x = 2;
        
        this.planeGroup.add(fuselage);
        this.planeGroup.add(mainWing);
        this.planeGroup.add(tailWing);
        this.planeGroup.add(tailFin);
        this.planeGroup.add(this.propeller);
        
        this.scene.add(this.planeGroup);
        this.camera.position.set(3, 3, 7);
        this.camera.lookAt(0, 0, 0);

        // Clouds
        this.clouds = [];
        const cloudGeo = new THREE.SphereGeometry(1, 8, 8);
        const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: false, opacity: 0.8, transparent: true });
        for(let i=0; i<10; i++) {
            const cloud = new THREE.Mesh(cloudGeo, cloudMat);
            cloud.position.set(
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 10 - 5,
                (Math.random() - 0.5) * 20
            );
            cloud.scale.set(1 + Math.random(), 0.5 + Math.random(), 1 + Math.random());
            this.scene.add(cloud);
            this.clouds.push(cloud);
        }

        this.animate();
    }
    animate() {
        requestAnimationFrame(() => this.animate());
        // Rotate Propeller
        if(this.propeller) this.propeller.rotation.x += 0.5;
        
        // Gentle float
        this.planeGroup.position.y = Math.sin(Date.now() * 0.002) * 0.2;
        this.planeGroup.rotation.z = Math.sin(Date.now() * 0.001) * 0.1;
        this.planeGroup.rotation.x = Math.sin(Date.now() * 0.0015) * 0.05;

        // Move clouds
        this.clouds.forEach(c => {
            c.position.x -= 0.05;
            if(c.position.x < -10) c.position.x = 10;
        });

        this.renderer.render(this.scene, this.camera);
    }
}

// --- Hotel Scene (Procedural Building) ---
class HotelScene {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if(!this.container) return;
        
        const w = this.container.clientWidth || 300;
        const h = this.container.clientHeight || 200;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        this.renderer.setSize(w, h);
        this.container.innerHTML = '';
        this.container.appendChild(this.renderer.domElement);

        // Lights
        const amb = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(amb);
        const spot = new THREE.SpotLight(0xffdea0, 1);
        spot.position.set(10, 20, 10);
        this.scene.add(spot);

        // Building
        const buildingGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 4), new THREE.MeshStandardMaterial({ color: 0x34495e }));
        buildingGroup.add(body);
        
        // Windows (Glowing)
        const windowGeo = new THREE.PlaneGeometry(0.3, 0.4);
        const windowMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f }); // Lit window
        const darkMat = new THREE.MeshBasicMaterial({ color: 0x2c3e50 });  // Dark window

        for(let y = -3; y <= 3; y++) {
            for(let x = -1.5; x <= 1.5; x += 1) {
                // Front
                const isLit = Math.random() > 0.3;
                const win = new THREE.Mesh(windowGeo, isLit ? windowMat : darkMat);
                win.position.set(x, y, 2.01);
                buildingGroup.add(win);
                
                // Side
                const isLitSide = Math.random() > 0.3;
                const winSide = new THREE.Mesh(windowGeo, isLitSide ? windowMat : darkMat);
                winSide.rotation.y = Math.PI/2;
                winSide.position.set(2.01, y, x);
                buildingGroup.add(winSide);
            }
        }
        
        // Base
        const grass = new THREE.Mesh(new THREE.CircleGeometry(8, 32), new THREE.MeshStandardMaterial({ color: 0x27ae60 }));
        grass.rotation.x = -Math.PI/2;
        grass.position.y = -4;
        buildingGroup.add(grass);
        
        this.hotel = buildingGroup;
        this.scene.add(buildingGroup);
        
        this.camera.position.set(12, 5, 12);
        this.camera.lookAt(0, 0, 0);
        
        this.animate();
    }
    animate() {
        requestAnimationFrame(() => this.animate());
        this.hotel.rotation.y += 0.005;
        this.renderer.render(this.scene, this.camera);
    }
}

// --- Global Rain System ---
class RainSystem {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if(!this.container) return;
        
        const w = window.innerWidth;
        const h = window.innerHeight;

        this.scene = new THREE.Scene();
        this.camera = new THREE.OrthographicCamera(w / -2, w / 2, h / 2, h / -2, 1, 1000);
        this.camera.position.z = 100;
        
        this.renderer = new THREE.WebGLRenderer({ alpha: true });
        this.renderer.setSize(w, h);
        this.container.appendChild(this.renderer.domElement);

        // Particles
        const geometry = new THREE.BufferGeometry();
        const count = 1500;
        const positions = new Float32Array(count * 3);
        const velocities = [];

        for(let i=0; i<count; i++) {
            positions[i*3] = (Math.random() - 0.5) * w;
            positions[i*3+1] = (Math.random() - 0.5) * h;
            positions[i*3+2] = 0;
            velocities.push(2 + Math.random() * 3);
        }
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const material = new THREE.PointsMaterial({
            color: 0xa4b0be,
            size: 2,
            transparent: true,
            opacity: 0.6
        });
        
        this.rainSystem = new THREE.Points(geometry, material);
        this.scene.add(this.rainSystem);
        this.velocities = velocities;

        window.addEventListener('resize', () => {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.camera.left = window.innerWidth / -2;
            this.camera.right = window.innerWidth / 2;
            this.camera.top = window.innerHeight / 2;
            this.camera.bottom = window.innerHeight / -2;
            this.camera.updateProjectionMatrix();
        });

        this.animate();
    }
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const positions = this.rainSystem.geometry.attributes.position.array;
        
        for(let i=0; i<1500; i++) {
            positions[i*3+1] -= this.velocities[i]; // Move down
            if(positions[i*3+1] < -window.innerHeight/2) {
                positions[i*3+1] = window.innerHeight/2;
            }
        }
        this.rainSystem.geometry.attributes.position.needsUpdate = true;
        this.renderer.render(this.scene, this.camera);
    }
}

// Expose classes globally
window.BusScene = BusScene;
window.PlaneScene = PlaneScene;
window.HotelScene = HotelScene;
window.RainSystem = RainSystem;
