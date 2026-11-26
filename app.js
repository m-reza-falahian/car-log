(function () {
    var K = "car-service-log-v1";
    var DEF = [["تعویض روغن موتور", 10000, 6], ["فیلتر روغن", 10000, 6], ["فیلتر هوا", 20000, 12], ["فیلتر کابین", 15000, 12], ["لنت ترمز", 30000, 24], ["روغن ترمز", 40000, 24], ["شمع", 40000, 36], ["تسمه تایم", 80000, 60], ["باتری", 0, 36]];
    function defaults() { return { car: { name: "", odo: 0 }, items: DEF.map(function (d, i) { return { id: "i" + i, name: d[0], km: d[1], mo: d[2] } }), recs: [] } }
    function load() { try { var r = localStorage.getItem(K); if (r) { var s = JSON.parse(r); if (s && s.items && s.recs && s.car) { s.recs.forEach(function (r) { if (!r.items) r.items = r.item ? [r.item] : [] }); return s } } } catch (e) { } return defaults() }
    var S = load(); var editing = null, confirmDel = null;
    function save() { try { localStorage.setItem(K, JSON.stringify(S)) } catch (e) { } }
    var $ = function (id) { return document.getElementById(id) };
    var fa = function (n) { return Number(n).toLocaleString("fa-IR") };
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] }) }
    function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") }
    function fdate(s) { try { return new Date(s + "T12:00:00").toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" }) } catch (e) { return s } }
    function lastRec(id) { var r = S.recs.filter(function (x) { return x.items.indexOf(id) > -1 }); r.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.odo - a.odo }); return r[0] }
    function status(it) {
        var l = lastRec(it.id);
        if (!l) return { c: "none", t: "ثبت نشده", m: "هنوز سرویسی ثبت نشده است." + (it.km ? " فاصله: هر " + fa(it.km) + " کیلومتر" : "") + (it.mo ? (it.km ? " یا " : " فاصله: ") + "هر " + fa(it.mo) + " ماه" : "") };
        var parts = [], cls = "ok", txt = "سالم";
        if (it.km) {
            var left = l.odo + it.km - S.car.odo;
            if (left < 0) { cls = "bad"; parts.push(fa(-left) + " کیلومتر از موعد گذشته") }
            else { if (left <= 1000 && cls !== "bad") cls = "soon"; parts.push(fa(left) + " کیلومتر مانده") }
        }
        if (it.mo) {
            var d = new Date(l.date + "T12:00:00"); d.setMonth(d.getMonth() + it.mo);
            var days = Math.round((d - new Date()) / 864e5);
            if (days < 0) { cls = "bad"; parts.push(fa(-days) + " روز از موعد گذشته") }
            else { if (days <= 30 && cls === "ok") cls = "soon"; parts.push(fa(days) + " روز مانده") }
        }
        if (cls === "bad") txt = "موعد گذشته"; else if (cls === "soon") txt = "نزدیک موعد";
        return { c: cls, t: txt, m: "آخرین سرویس: " + fdate(l.date) + " در " + fa(l.odo) + " کیلومتر. " + parts.join("، ") }
    }
    function renderOdo() {
        var s = String(Math.max(0, Math.floor(S.car.odo))).padStart(6, "0").slice(-7);
        $("digits").innerHTML = s.split("").map(function (d) { return "<span>" + d + "</span>" }).join("")
    }
    function render() {
        $("title").textContent = S.car.name ? "دفترچه سرویس " + S.car.name : "دفترچه سرویس خودرو";
        renderOdo();
        var order = { bad: 0, soon: 1, ok: 2, none: 3 };
        var list = S.items.map(function (it) { return { it: it, st: status(it) } }).sort(function (a, b) { return order[a.st.c] - order[b.st.c] });
        $("items").innerHTML = list.map(function (x) { var it = x.it; if (editing === it.id) { return '<div class="item editing"><div class="row"><div class="full"><label>نام سرویس<input data-f="name" value="' + esc(it.name) + '"></label></div><div><label>هر چند کیلومتر (۰ = بدون محدودیت)<input data-f="km" type="number" inputmode="numeric" min="0" value="' + (it.km || 0) + '"></label></div><div><label>هر چند ماه (۰ = بدون محدودیت)<input data-f="mo" type="number" inputmode="numeric" min="0" value="' + (it.mo || 0) + '"></label></div></div>' + (confirmDel === it.id ? '<p class="warn">با حذف این سرویس، سابقه‌ی ثبت‌شده‌ی آن هم از تاریخچه پاک می‌شود. حذف شود؟</p><button class="danger" data-rm2="' + it.id + '">بله، حذف شود</button> <button data-cancel>انصراف</button>' : '<button class="primary" data-save="' + it.id + '">ذخیره</button> <button data-cancel>انصراف</button> <button class="link" data-rm="' + it.id + '">حذف این نوع سرویس</button>') + '</div>' } return '<div class="item ' + x.st.c + '"><b>' + esc(it.name) + '</b><span class="act"><span class="tag">' + x.st.t + '</span><button class="link ed" data-edit="' + it.id + '">ویرایش</button></span><span class="meta">' + x.st.m + '</span></div>' }).join("");
        var box = $("rItems"), chk = {};
        box.querySelectorAll("input:checked").forEach(function (c) { chk[c.value] = 1 });
        box.innerHTML = S.items.map(function (it) { return '<label><input type="checkbox" value="' + it.id + '"' + (chk[it.id] ? " checked" : "") + '>' + esc(it.name) + '</label>' }).join("");
        var recs = S.recs.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.odo - a.odo) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0) });
        var nm = {}; S.items.forEach(function (i) { nm[i.id] = i.name });
        $("hist").innerHTML = recs.length ? recs.map(function (r) { return '<div class="rec"><b>' + esc(r.items.map(function (i) { return nm[i] || "سرویس حذف‌شده" }).join("، ")) + '</b><button class="link" data-del="' + r.id + '">حذف</button><span class="meta">' + fdate(r.date) + " · " + fa(r.odo) + " کیلومتر" + (r.cost ? " · " + fa(r.cost) + " تومان" : "") + (r.note ? " · " + esc(r.note) : "") + '</span></div>' }).join("") : '<div class="empty">هنوز سرویسی ثبت نشده. از فرم بالا اولین سرویس را ثبت کنید.</div>';
        var tot = S.recs.reduce(function (a, r) { return a + (r.cost || 0) }, 0);
        $("total").textContent = tot ? "مجموع هزینه‌ها: " + fa(tot) + " تومان" : "";
    }
    var ft; function flash(t) { var f = $("flash"); f.textContent = t; clearTimeout(ft); ft = setTimeout(function () { f.textContent = "" }, 4000) }
    $("openRec").addEventListener("click", function () { $("rDate").value = today(); $("rOdo").value = S.car.odo || ""; $("msg").textContent = ""; $("dlg").showModal() });
    $("closeRec").addEventListener("click", function () { $("dlg").close() });
    $("dlg").addEventListener("click", function (e) { if (e.target === $("dlg")) $("dlg").close() });
    $("carName").value = S.car.name; $("carOdo").value = S.car.odo || "";
    $("rDate").value = today(); $("rOdo").value = S.car.odo || "";
    $("carName").addEventListener("input", function (e) { S.car.name = e.target.value; save(); render() });
    $("carOdo").addEventListener("input", function (e) { S.car.odo = Math.max(0, Number(e.target.value) || 0); save(); render() });
    $("addRec").addEventListener("click", function () {
        var odo = Number($("rOdo").value), date = $("rDate").value, m = $("msg");
        if (!date || !(odo >= 0) || $("rOdo").value === "") { m.textContent = "تاریخ و کیلومتر را وارد کنید."; return }
        var ids = [].map.call($("rItems").querySelectorAll("input:checked"), function (c) { return c.value });
        if (!ids.length) { m.textContent = "حداقل یک سرویس را انتخاب کنید."; return }
        S.recs.push({ id: "r" + Date.now(), items: ids, date: date, odo: odo, cost: Number($("rCost").value) || 0, note: $("rNote").value.trim() });
        if (odo > S.car.odo) { S.car.odo = odo; $("carOdo").value = odo }
        $("rCost").value = ""; $("rNote").value = ""; $("rItems").querySelectorAll("input").forEach(function (c) { c.checked = false }); m.textContent = ""; flash(ids.length > 1 ? fa(ids.length) + " سرویس با هم ثبت شد." : "سرویس ثبت شد."); $("dlg").close(); save(); render()
    });
    $("addItem").addEventListener("click", function () {
        var n = $("nName").value.trim(); if (!n) return;
        S.items.push({ id: "i" + Date.now(), name: n, km: Number($("nKm").value) || 0, mo: Number($("nMo").value) || 0 });
        $("nName").value = ""; $("nKm").value = ""; $("nMo").value = ""; save(); render()
    });
    $("items").addEventListener("click", function (e) {
        var t = e.target; if (!t.getAttribute) return;
        var id = t.getAttribute("data-edit");
        if (id) { editing = id; confirmDel = null; render(); return }
        if (t.getAttribute("data-cancel") !== null) { editing = null; confirmDel = null; render(); return }
        id = t.getAttribute("data-rm");
        if (id) { confirmDel = id; render(); return }
        id = t.getAttribute("data-rm2");
        if (id) { S.items = S.items.filter(function (i) { return i.id !== id }); S.recs.forEach(function (r) { r.items = r.items.filter(function (x) { return x !== id }) }); S.recs = S.recs.filter(function (r) { return r.items.length }); editing = null; confirmDel = null; save(); render(); return }
        id = t.getAttribute("data-save");
        if (id) {
            var box = t.closest(".item"), nf = box.querySelector('[data-f="name"]'), nm = nf.value.trim();
            if (!nm) { nf.focus(); return }
            var it = S.items.filter(function (i) { return i.id === id })[0];
            if (it) { it.name = nm; it.km = Math.max(0, Number(box.querySelector('[data-f="km"]').value) || 0); it.mo = Math.max(0, Number(box.querySelector('[data-f="mo"]').value) || 0) }
            editing = null; confirmDel = null; save(); render()
        }
    });
    $("hist").addEventListener("click", function (e) {
        var id = e.target.getAttribute && e.target.getAttribute("data-del");
        if (id) { S.recs = S.recs.filter(function (r) { return r.id !== id }); save(); render() }
    });
    render();
})();