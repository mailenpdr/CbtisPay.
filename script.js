import { db } from './firebase-config.js';
import { 
    doc, getDoc, setDoc, onSnapshot, updateDoc, collection, addDoc, query, where, getDocs, orderBy 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";


export async function login() {
    const usuarioIngresado = document.getElementById('usuario').value.trim(); 
    const passwordDigitada = document.getElementById('pass').value;
    const rolSeleccionado = document.getElementById('rol').value;
    const btn = document.getElementById('btnAcceder');

    if (!usuarioIngresado || !passwordDigitada || !rolSeleccionado) {
        alert("⚠️ Completa todos los campos");
        return;
    }

    btn.innerText = "VERIFICANDO...";
    btn.disabled = true;

    try {
        const docRef = doc(db, "usuarios", usuarioIngresado);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const datos = docSnap.data();
           
            const contraseñaEnBD = datos.pass || datos.password;

            if (contraseñaEnBD === passwordDigitada && datos.rol === rolSeleccionado) {
                localStorage.setItem('usuarioActivo', usuarioIngresado);
                localStorage.setItem('rolUsuario', rolSeleccionado);
                
                btn.innerText = "¡ÉXITO!";
                setTimeout(() => {
                    window.location.assign(`dashboard_${rolSeleccionado}.html`);
                }, 500);
            } else {
                alert("❌ Contraseña o Rol incorrectos");
                resetBtn(btn);
            }
        } else {
            alert("❓ El usuario no existe");
            resetBtn(btn);
        }
    } catch (error) {
        console.error("Error Login:", error);
        alert("Error de conexión");
        resetBtn(btn);
    }
}

function resetBtn(btn) {
    btn.innerText = "ACCEDER AHORA";
    btn.disabled = false;
}


export async function registrarAlumnoReal() {
    const correo = document.getElementById('correo').value.trim();
    const btn = document.querySelector('#formRegistroAlumno button');
    btn.innerText = "GUARDANDO...";
    btn.disabled = true;

    try {
        await setDoc(doc(db, "usuarios", correo), {
            nombre: document.getElementById('nombre').value,
            pass: document.getElementById('password').value,
            rol: "alumno",
            correo: correo,
            n_control: document.getElementById('n_control').value.trim(),
            grado: document.querySelector('select[name="grado"]').value,
            grupo: document.querySelector('input[name="grupo"]').value,
            saldo: 0,
            fechaRegistro: new Date().toISOString()
        });
        alert("✅ ¡Alumno registrado!");
        window.location.href = "index.html";
    } catch (e) { alert("Error: " + e.message); btn.disabled = false; }
}

export async function registrarPadreReal() {
    const email = document.getElementById('email_tutor').value.trim();
    try {
        await setDoc(doc(db, "usuarios", email), {
            email: email,
            pass: document.getElementById('pass').value,
            hijo_correo: document.getElementById('correo_hijo').value.trim(), // Importante para el historial
            rol: "padre",
            fechaRegistro: new Date().toISOString()
        });
        alert("✅ Tutor registrado.");
        window.location.href = "index.html";
    } catch (e) { alert("Error: " + e.message); }
}

export async function registrarTiendaReal() {
    const email = document.getElementById('email_tienda').value.trim();
    try {
        await setDoc(doc(db, "usuarios", email), {
            email: email,
            pass: document.getElementById('pass_tienda').value,
            rol: "tienda",
            nombre_tienda: document.getElementById('nombre_tienda').value,
            fechaRegistro: new Date().toISOString()
        });
        alert("✅ Tienda activada.");
        window.location.href = "index.html";
    } catch (e) { alert("Error: " + e.message); }
}


export function cargarDatosUsuario() {
    const user = localStorage.getItem('usuarioActivo');
    if (!user) return;

    onSnapshot(doc(db, "usuarios", user), (docSnap) => {
        if (docSnap.exists()) {
            const datos = docSnap.data();
            if (document.getElementById('saldo-display')) {
                document.getElementById('saldo-display').innerText = `$${parseFloat(datos.saldo || 0).toFixed(2)}`;
            }
            if (document.getElementById('user-name')) {
                document.getElementById('user-name').innerText = datos.nombre || datos.email || "Usuario";
            }
        }
    });
}


export async function procesarCompra(correoAlumno, monto, detalle) {
    try {
        const alumnoRef = doc(db, "usuarios", correoAlumno);
        const alumnoSnap = await getDoc(alumnoRef);

        if (!alumnoSnap.exists()) return { success: false, msg: "Alumno no encontrado" };

        const saldoActual = alumnoSnap.data().saldo || 0;
        if (saldoActual < monto) return { success: false, msg: "Saldo insuficiente" };

      
        await updateDoc(alumnoRef, { saldo: saldoActual - monto });

       
        const transaccion = {
            usuario: correoAlumno,
            monto: monto,
            detalle: detalle,
            tipo: "gasto",
            fecha: new Date().toISOString(),
            timestamp: Date.now()
        };
        await addDoc(collection(db, "historial"), transaccion);

        return { success: true };
    } catch (error) {
        console.error(error);
        return { success: false, msg: "Error en el proceso" };
    }
}

export function escucharHistorial(contenedorId) {
    const user = localStorage.getItem('usuarioActivo');
    const rol = localStorage.getItem('rolUsuario');
    const contenedor = document.getElementById(contenedorId);
    if (!user || !contenedor) return;

    let q;
    if (rol === "alumno") {
        q = query(collection(db, "historial"), where("usuario", "==", user), orderBy("timestamp", "desc"));
    } else if (rol === "padre") {
        
        getDoc(doc(db, "usuarios", user)).then(padreSnap => {
            const hijoCorreo = padreSnap.data().hijo_correo;
            const qPadre = query(collection(db, "historial"), where("usuario", "==", hijoCorreo), orderBy("timestamp", "desc"));
            renderizar(qPadre, contenedor);
        });
        return;
    }
    
    if (q) renderizar(q, contenedor);
}

function renderizar(q, contenedor) {
    onSnapshot(q, (snapshot) => {
        contenedor.innerHTML = "";
        if (snapshot.empty) {
            contenedor.innerHTML = "<p style='text-align:center; opacity:0.5;'>Sin movimientos aún.</p>";
            return;
        }
        snapshot.forEach((doc) => {
            const t = doc.data();
            const esGasto = t.tipo === "gasto";
            contenedor.innerHTML += `
                <div class="producto-row" style="margin-bottom: 15px; animation: fadeInUp 0.5s ease;">
                    <div>
                        <span style="font-weight: 700; display: block;">${t.detalle}</span>
                        <span style="font-size: 0.7rem; color: #888;">${new Date(t.fecha).toLocaleString()}</span>
                    </div>
                    <div style="text-align: right;">
                        <span style="font-weight: 800; color: ${esGasto ? '#d63031' : '#00b894'};">
                            ${esGasto ? '-' : '+'}$${parseFloat(t.monto).toFixed(2)}
                        </span>
                    </div>
                </div>`;
        });
    });
}


window.login = login;
window.registrarAlumnoReal = registrarAlumnoReal;
window.registrarPadreReal = registrarPadreReal;
window.registrarTiendaReal = registrarTiendaReal;
window.cargarDatosUsuario = cargarDatosUsuario;
window.procesarCompra = procesarCompra;
window.escucharHistorial = escucharHistorial;