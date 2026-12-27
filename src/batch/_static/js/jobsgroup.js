/*
 * batch (V12 Mercurio): grupo de tareas en la vista común de formulario (jobsgroup/vista.json, "script").
 *   - Alta: la contraseña no se ve al escribirla y se confirma.
 *   - Edición: la contraseña no se muestra ni se envía al guardar; se cambia aparte, en su ventana.
 * El servidor guarda su MD5 (batch.grupo.ddm.clave_init); newPwd dice que llega una nueva.
 */
(function (global) {
    "use strict";
    const D = global.V12Document;
    const clave = document.getElementById("mv_apikey");
    if (!D || !clave) return;
    const form = clave.closest("form"), caja = clave.closest("div");
    const id = Number(form.getAttribute("data-el-id") || 0);
    const NO_COINCIDEN = "Las contraseñas no coinciden.";

    // Control de contraseña con su rótulo, igual al que pintó la vista común
    function campo(texto, idCampo, clase, enVentana) {
        const d = document.createElement("div"), l = document.createElement("small"), c = document.createElement("input");
        d.className = clase || "";
        l.className = enVentana ? "" : "fw-bold"; l.textContent = texto + ":";
        c.type = "password"; c.id = idCampo; c.maxLength = 32; c.className = "induxsoft-form-control mb-2"; c.required = !enVentana; c.autocomplete = "new-password";
        d.append(l, c);
        return { caja: d, control: c };
    }
    // Aviso debajo del primero mientras los dos no coincidan
    function vigila(a, b, aviso) {
        const revisa = () => { aviso.textContent = a.value !== b.value ? NO_COINCIDEN : ""; };
        [a, b].forEach((c) => c.addEventListener("input", revisa));
    }
    const aviso = document.createElement("small");
    aviso.className = "text-danger d-block";

    if (!id) {
        const otra = campo("Confirmar contraseña", "pwd2", "col-sm-4");
        clave.type = "password";
        clave.maxLength = 32;
        clave.autocomplete = "new-password";
        caja.append(aviso);
        caja.after(otra.caja);
        vigila(clave, otra.control, aviso);
        D.extend({
            beforeSave(cuerpo) {
                if (clave.value !== otra.control.value) throw { code: 0, message: NO_COINCIDEN };
                return cuerpo;
            }
        });
        return;
    }

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn btn-sm btn-light induxsoft-corners d-block mb-2 border";
    boton.textContent = "Cambiar contraseña";
    boton.addEventListener("click", cambia);
    caja.className = "col-sm-6 d-flex align-items-end mb-1";
    caja.replaceChildren(boton);
    D.extend({
        beforeSave(cuerpo) { delete cuerpo.apikey; return cuerpo; }
    });

    async function cambia() {
        const contenido = document.createElement("div");
        const nueva = campo("Nueva contraseña", "pwd1", "", true), otra = campo("Confirmar contraseña", "pwd2", "", true);
        contenido.append(nueva.caja, otra.caja, aviso);
        aviso.textContent = "";
        vigila(nueva.control, otra.control, aviso);
        const si = await D.dialog({
            title: "Cambiar contraseña", element: contenido,
            buttons: [{ text: "Cancelar", value: null }, { text: "Aceptar", value: "si", primary: true }]
        });
        if (si !== "si") return;
        if (nueva.control.value !== otra.control.value) { alert(NO_COINCIDEN); return; }
        if (nueva.control.value === "") return;
        const version = form.querySelector('[name="sys_recver"]');
        try {
            const d = await D._request(D.base + id + "/", "PATCH", { sys_recver: version.value, apikey: nueva.control.value, newPwd: true });
            if (d && d.sys_recver !== undefined) version.value = d.sys_recver;
            alert("Contraseña cambiada con éxito.");
        } catch (e) { alert("No fue posible cambiar la contraseña\n" + e.message); }
    }
})(window);
