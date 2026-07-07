async function test() {
  const res = await fetch("http://localhost:3000/api/whatsapp/send-direct", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey: "test",
      numbers: "90500",
      message: "hello"
    })
  });
  const data = await res.json();
  console.log(data);
}
test();
