using System.Globalization;
using System.Net;
using System.Text.Json;
using SOMS.Domain.Entities;

namespace SOMS.Infrastructure.Services;

internal static class PortalReceiptHtml
{
    internal static string Render(ElectronicReceipt receipt)
    {
        static string H(string? text) => WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(text) ? "—" : text);
        static string Money(decimal value) => value.ToString("N0", CultureInfo.GetCultureInfo("vi-VN")) + " đ";
        var issued = receipt.IssuedAt.AddHours(7);
        using var items = JsonDocument.Parse(receipt.FeeItemsJson);
        var rows = string.Concat(items.RootElement.EnumerateArray().Select((item, index) =>
            $"<tr><td>{index + 1:00}</td><td>{H(item.GetProperty("title").GetString())}</td><td>{Money(item.GetProperty("amount").GetDecimal())}</td></tr>"));

        return $$$"""
            <!doctype html>
            <html lang="vi">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Biên nhận {{{H(receipt.ReceiptCode)}}}</title>
              <style>
                * { box-sizing:border-box }
                body { margin:0; background:#eef3f9; color:#142945; font:15px/1.5 "Segoe UI",Arial,sans-serif; font-variant-numeric:tabular-nums }
                main { width:min(760px,94%); margin:clamp(18px,5vh,56px) auto; --pad:clamp(18px,5vw,40px) }
                article { background:white; border-radius:20px; overflow:hidden; box-shadow:0 12px 44px #12356c12,0 1px 4px #12356c12 }
                header,footer,.brand,.status,button,.total { display:flex; align-items:center }
                header,footer,.total { justify-content:space-between; gap:14px }
                header { position:relative; isolation:isolate; overflow:hidden; color:white; background:linear-gradient(115deg,#082952,#104eb1); padding:24px var(--pad) 28px; flex-wrap:wrap }
                header:before { content:""; position:absolute; inset:0; z-index:-1; background:repeating-radial-gradient(ellipse 250px 190px at 90% 155%,transparent 0 12px,#ffffff13 13px,transparent 14px 18px); mask-image:linear-gradient(90deg,transparent 22%,black) }
                .brand { gap:10px; font-size:20px; font-weight:750; letter-spacing:1px }
                .brand svg { border:1px solid #ffffff45; background:#ffffff17; border-radius:11px; padding:6px }
                svg { flex:none; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round }
                .school { font-weight:500; text-align:right; overflow-wrap:anywhere }
                section { padding:28px var(--pad) 0 }
                .heading { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap }
                h1 { margin:0; font-size:clamp(23px,4vw,30px); line-height:1.25; letter-spacing:-.7px }
                .status { gap:6px; padding:5px 11px; border-radius:30px; color:#087653; background:#e5f8ef; font-weight:600; font-size:13px }
                .code { color:#526781; font-size:13px; margin:10px 0 24px; overflow-wrap:anywhere }
                code { font:13px/1.6 Consolas,monospace; color:#264467; user-select:all }
                dl { margin:0 0 24px; display:grid; grid-template-columns:1.25fr 1fr .65fr; gap:18px 14px; border-block:1px solid #dfe7f1; padding:20px 0 }
                dt { color:#61748c; font-size:13px; margin-bottom:3px }
                dd { margin:0; font-weight:600; overflow-wrap:anywhere }
                dl div:last-child { grid-column:span 2 }
                table { width:100%; border-collapse:collapse; text-align:left }
                thead { background:#f1f5fb; color:#415978; font-size:13px }
                th,td { padding:12px 10px }
                th:first-child,td:first-child { width:56px; text-align:center; color:#637992; border-radius:9px 0 0 9px }
                th:last-child,td:last-child { text-align:right; border-radius:0 9px 9px 0; padding-right:16px; white-space:nowrap }
                td { padding-block:18px; font-weight:600; overflow-wrap:anywhere }
                tbody tr+tr { border-top:1px solid #e3ebf4 }
                .total { position:relative; padding:20px var(--pad); background:#f4f8ff; border-top:2px dashed #d2dfef; font-weight:600; flex-wrap:wrap }
                .total:before,.total:after { content:""; position:absolute; top:-12px; width:22px; height:22px; border-radius:50%; background:#eef3f9 }
                .total:before { left:-11px }
                .total:after { right:-11px }
                strong { color:#1056be; font-size:clamp(24px,4vw,30px); letter-spacing:-.5px; overflow-wrap:anywhere }
                footer { margin:20px 0; color:#526781; font-size:13px }
                button { gap:9px; background:#155ed4; color:white; border:0; border-radius:11px; font:600 15px "Segoe UI",Arial,sans-serif; padding:13px 22px; cursor:pointer; white-space:nowrap; justify-content:center; box-shadow:0 3px 8px #155ed427 }
                button:hover { background:#104bad }
                button:focus-visible { outline:3px solid #407ae0; outline-offset:3px }
                @media screen and (max-width:560px) {
                  body { font-size:14px }
                  header,footer { flex-direction:column; align-items:stretch; gap:8px }
                  header { padding-block:16px }
                  .school { text-align:left }
                  section { padding-top:20px }
                  .code { margin-bottom:16px }
                  code { display:block; margin-top:3px }
                  dl { grid-template-columns:1fr 1fr; gap:12px; padding:15px 0; margin-bottom:16px }
                  dl div:first-child,dl div:nth-child(4) { grid-column:span 2 }
                  th,td { padding-inline:6px }
                  th:first-child,td:first-child { width:32px }
                  th:last-child,td:last-child { padding-right:8px }
                  footer { text-align:center; gap:14px }
                  button { order:-1 }
                }
                @page { size:A4; margin:16mm }
                @media print {
                  body,header,.total { background:white; color:#142945 }
                  main { width:100%; margin:0; --pad:0px }
                  article { box-shadow:none; border-radius:0; overflow:visible }
                  header { border-bottom:2px solid; padding:0 0 16px }
                  footer,header:before,.total:before,.total:after { display:none }
                  header,dl,tr,.total { break-inside:avoid }
                  thead { display:table-header-group; border-bottom:1px solid }
                  tbody tr:last-child { break-after:avoid }
                }
              </style>
            </head>
            <body>
              <main>
                <article>
                  <header>
                    <div class="brand">
                      <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/></svg>
                      SOMS
                    </div>
                    <div class="school">{{{H(receipt.SchoolName)}}}</div>
                  </header>
                  <section>
                    <div class="heading">
                      <h1>Biên nhận khoản thu</h1>
                      <span class="status">
                        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>
                        Đã ghi nhận
                      </span>
                    </div>
                    <p class="code">Mã biên nhận &nbsp;<code>{{{H(receipt.ReceiptCode)}}}</code></p>
                    <dl>
                      <div><dt>Học sinh</dt><dd>{{{H(receipt.StudentName)}}}</dd></div>
                      <div><dt>Mã học sinh</dt><dd>{{{H(receipt.StudentCode)}}}</dd></div>
                      <div><dt>Lớp</dt><dd>{{{H(receipt.ClassName)}}}</dd></div>
                      <div><dt>Thời gian ghi nhận</dt><dd>{{{issued:dd/MM/yyyy}}} · {{{issued:HH:mm}}}</dd></div>
                      <div><dt>Phương thức thanh toán</dt><dd>{{{H(receipt.PaymentMethod)}}}</dd></div>
                    </dl>
                    <table aria-label="Chi tiết khoản thu">
                      <thead><tr><th scope="col">STT</th><th scope="col">Khoản thu</th><th scope="col">Số tiền</th></tr></thead>
                      <tbody>{{{rows}}}</tbody>
                    </table>
                  </section>
                  <div class="total">Tổng đã thu <strong>{{{Money(receipt.TotalAmount)}}}</strong></div>
                </article>
                <footer>
                  <span>Để lưu bản PDF, chọn “Lưu dưới dạng PDF” trong hộp thoại in.</span>
                  <button type="button" onclick="window.print()">
                    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6zM17 11.5h1"/></svg>
                    In biên nhận
                  </button>
                </footer>
              </main>
            </body>
            </html>
            """;
    }
}
