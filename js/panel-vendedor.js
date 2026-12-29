// js/panel-vendedor.js
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- 1. Autenticación y redirección ---
async function verificarSesionVendedor() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        window.location.href = 'login.html'; // Redirigir si no hay sesión
        return null;
    }

    // Verificar que el usuario tenga el rol 'vendedor'
    // Esto depende de cómo esté definido el rol en tu esquema (ej. en la tabla 'perfiles')
    // Ajusta esta consulta según tu esquema real.
    const { data: perfil, error } = await supabase
        .from('perfiles') // Asume que existe una tabla 'perfiles' con columna 'rol'
        .select('rol')
        .eq('id', user.id)
        .single();

    if (error || perfil?.rol !== 'vendedor') {
        await supabase.auth.signOut();
        window.location.href = 'login.html';
        return null;
    }
    return user;
}

// --- 2. Obtener la tienda del vendedor ---
async function obtenerTienda(userId) {
    const { data: tienda, error } = await supabase
        .from('tiendas')
        .select('*')
        .eq('usuario_id', userId) // Ajusta el nombre de la columna según tu esquema
        .single();

    if (error) {
        console.error('No se encontró tienda para este vendedor:', error);
        // Podrías redirigir a una página para crear la tienda
        return null;
    }
    return tienda;
}

// --- 3. Listar las casas del vendedor ---
async function cargarCasas(tiendaId) {
    const { data: casas, error } = await supabase
        .from('productos_servicios')
        .select('*')
        .eq('tienda_id', tiendaId);

    if (error) {
        console.error('Error cargando casas:', error);
        return;
    }

    const lista = document.getElementById('lista-casas');
    lista.innerHTML = '';
    casas.forEach(casa => {
        const div = document.createElement('div');
        div.className = 'casa-item';
        div.innerHTML = `
            <h4>${casa.titulo}</h4>
            <p>Precio: $${casa.precio}</p>
            <p>Provincia: ${casa.provincia || 'No especificada'}</p>
            <button onclick="editarCasa('${casa.id}')">Editar</button>
            <button onclick="eliminarCasa('${casa.id}')">Eliminar</button>
        `;
        lista.appendChild(div);
    });
}

// --- 4. Crear / Editar una casa ---
document.getElementById('btn-nueva-casa').addEventListener('click', () => {
    document.getElementById('modal-titulo').textContent = 'Nueva Casa';
    document.getElementById('form-casa').reset();
    document.getElementById('casa-id').value = '';
    document.getElementById('modal-casa').style.display = 'block';
});

document.getElementById('form-casa').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('casa-id').value;
    const casaData = {
        titulo: document.getElementById('casa-titulo').value,
        descripcion: document.getElementById('casa-descripcion').value,
        precio: parseFloat(document.getElementById('casa-precio').value),
        provincia: document.getElementById('casa-provincia').value,
        habitaciones: parseInt(document.getElementById('casa-habitaciones').value),
        imagen_url: document.getElementById('casa-imagen').value,
        // Añade aquí más campos según tu esquema
    };

    const user = await supabase.auth.getUser();
    const tienda = await obtenerTienda(user.data.user.id);

    if (id) {
        // Actualizar
        const { error } = await supabase
            .from('productos_servicios')
            .update(casaData)
            .eq('id', id);
        if (error) alert('Error al actualizar: ' + error.message);
    } else {
        // Crear
        const { error } = await supabase
            .from('productos_servicios')
            .insert([{ ...casaData, tienda_id: tienda.id }]);
        if (error) alert('Error al crear: ' + error.message);
    }

    document.getElementById('modal-casa').style.display = 'none';
    cargarCasas(tienda.id);
});

// --- 5. Eliminar una casa ---
async function eliminarCasa(id) {
    if (!confirm('¿Estás seguro de eliminar esta casa?')) return;
    const { error } = await supabase
        .from('productos_servicios')
        .delete()
        .eq('id', id);
    if (error) alert('Error al eliminar: ' + error.message);
    // Recargar la lista
    const user = await supabase.auth.getUser();
    const tienda = await obtenerTienda(user.data.user.id);
    cargarCasas(tienda.id);
}

// --- 6. Inicialización ---
window.onload = async () => {
    const user = await verificarSesionVendedor();
    if (!user) return;

    const tienda = await obtenerTienda(user.id);
    if (tienda) {
        document.getElementById('seccion-tienda').style.display = 'block';
        document.getElementById('nombre-tienda').textContent = tienda.nombre;
        cargarCasas(tienda.id);
    }

    document.getElementById('btn-logout').addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.href = 'login.html';
    });
};
