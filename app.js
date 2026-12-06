
(function(){
  var data={
    body:["Visit the health clinic","Walk in during clinic hours or book a slot below. For high fever, heavy bleeding, chest pain or difficulty breathing, call 112 now.","#book","Book a clinic visit"],
    mind:["Talk to a counsellor","Counselling is confidential and free. Book a session below. If you feel hopeless or unsafe, call Tele-MANAS on 14416 any time.","#book","Book counselling"],
    friend:["Tell the CARE team","You don’t have to handle this alone. Share what you’ve noticed and we’ll reach out gently. You can stay anonymous.","#concern","Report a concern"],
    now:["Call 112 first","If someone is in danger, call 112. For emotional crisis, call Tele-MANAS 14416. Then tell a faculty member or security so help reaches you quickly.","tel:112","Call 112"]
  };
  var box=document.getElementById("answer"),btns=document.querySelectorAll(".triage button");
  btns.forEach(function(b){b.addEventListener("click",function(){
    btns.forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});
    var d=data[b.dataset.k];
    box.innerHTML="";
    var h=document.createElement("h3");h.textContent=d[0];
    var p=document.createElement("p");p.textContent=d[1];
    var a=document.createElement("a");a.href=d[2];a.textContent=d[3];a.className="btn";a.style.display="inline-block";a.style.textDecoration="none";
    box.appendChild(h);box.appendChild(p);box.appendChild(a);
  })});

  var d=document.getElementById("bd");
  var t=new Date();d.min=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");

  async function send(url, body, errBox, btn) {
    btn.disabled = true;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const out = await res.json().catch(function(){ return {}; });
      if (!res.ok) { errBox.textContent = out.error || "Something went wrong. Please try again."; return false; }
      return true;
    } catch (e) {
      errBox.textContent = "Can’t reach the server. Check your connection and try again.";
      return false;
    } finally { btn.disabled = false; }
  }

  document.getElementById("bookForm").addEventListener("submit", async function(e){
    e.preventDefault();
    var n=bn.value.trim(), r=br.value.trim(), p=bp.value.trim(), dt=bd.value, err=document.getElementById("bErr");
    if(!n||!r||!p||!dt){err.textContent="Fill in your name, register number, phone and a date.";return}
    if(!/^[0-9+\s-]{7,15}$/.test(p)){err.textContent="Enter a valid phone number.";return}
    err.textContent="";
    var ok = await send("/api/appointments",
      {name:n, register_no:r, phone:p, service:bs.value, preferred_date:dt, message:bm.value.trim()},
      err, document.getElementById("bBtn"));
    if(!ok) return;
    var box=document.getElementById("bookOk");
    box.innerHTML="";
    var h=document.createElement("h3");h.textContent="Request received";
    var q=document.createElement("p");q.textContent=n+", we’ve noted your "+bs.value.toLowerCase()+" request for "+dt+". Staff will confirm by phone.";
    box.appendChild(h);box.appendChild(q);
    document.getElementById("bookWrap").hidden=true;box.hidden=false;box.scrollIntoView({block:"nearest"});
  });

  ca.addEventListener("change", function(){ document.getElementById("ccWrap").hidden = ca.checked; });

  document.getElementById("cForm").addEventListener("submit", async function(e){
    e.preventDefault();
    var err=document.getElementById("cErr");
    if(!cm.value.trim()){err.textContent="Describe what is happening so the team can help.";return}
    err.textContent="";
    var ok = await send("/api/concerns",
      {description:cm.value.trim(), location:cw.value.trim(), anonymous:ca.checked, contact:cc.value.trim()},
      err, document.getElementById("cBtn"));
    if(!ok) return;
    document.getElementById("cWrap").hidden=true;document.getElementById("cOk").hidden=false;
  });
})();
