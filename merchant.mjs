import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import {
  labels,
  listInquiries,
  quoteAmounts,
  saveQuote,
} from "./inquiry-store.mjs";

const help = `肾伴 · 商家询价

node merchant.mjs                 查看询价并逐项填写报价
node merchant.mjs list            查看所有询价及已发布的报价
node merchant.mjs quote <编号>    交互填写该询价的报价
node merchant.mjs quote <编号> USD <商品合计> <运费> <税费> ["备注"] [--fee <本单代购费>]

币种支持 USD 或 CNY。费用最多两位小数，代购费按整单填一次。
不填代购费时暂不计入总额，填 0 表示明确免收。
A 线运费已含关税时，请勿重复计入同一笔关税。
例如商品 24.50、运费 3.25、税费 1.50，合计 29.25。加上 --fee 2.00 后总额为 31.25。`;

function showAmounts(q) {
  const fee =
    q.serviceFee == null ? "" : " + 代购费 " + q.serviceFee.toFixed(2);
  console.log(
    `   ${q.currency}  商品 ${q.products.toFixed(2)} + 运费 ${q.shipping.toFixed(2)} + 税费 ${q.tax.toFixed(2)}${fee} = 总额 ${q.total.toFixed(2)}`,
  );
  if (q.serviceFee == null) console.log("   代购费未注明，暂未计入总额。");
}

function showInquiry(row, i) {
  const stamp = new Date(row.createdAt).toLocaleString("zh-CN", {
    hour12: false,
  });
  console.log(
    "\n" +
      (i + 1) +
      ". " +
      row.id +
      "  " +
      (row.status === "quoted" ? "已报价" : "待报价") +
      "  " +
      stamp,
  );
  console.log("   收货地区：" + (row.region || "待确认"));
  row.items.forEach((item) =>
    console.log("   " + labels.get(item.id) + "  × " + item.quantity),
  );
  if (row.quote) {
    const q = row.quote;
    showAmounts(q);
    if (q.note) console.log("   备注：" + q.note);
  }
}

async function quote(id, details) {
  const result = await saveQuote(id, details);
  console.log("已发布报价，患者可刷新询价查看。");
  showInquiry(result, 0);
}

async function interactive(rows, selected) {
  if (selected?.quote) return showInquiry(selected, 0);
  if (!stdin.isTTY)
    throw Error("交互菜单需要终端。在脚本中请使用完整的 quote 命令。");
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    let order = selected;
    if (!order) {
      rows.forEach(showInquiry);
      const answer = (
        await rl.question("\n输入待报价的序号（直接回车退出）：")
      ).trim();
      if (!answer) return;
      if (!/^\d+$/.test(answer) || !rows[Number(answer) - 1])
        throw Error("未找到这个序号。");
      order = rows[Number(answer) - 1];
    }
    showInquiry(order, 0);
    if (order.status === "quoted") return;
    const currency =
      (await rl.question("币种 USD/CNY（回车为 USD）："))
        .trim()
        .toUpperCase() || "USD";
    const products = (await rl.question("商品合计：")).trim();
    const shipping = (await rl.question("运费：")).trim();
    console.log("A 线运费已含关税时，请勿重复计入同一笔关税。");
    const tax = (await rl.question("税费：")).trim();
    const serviceFee = (
      await rl.question("本单代购费（选填，回车暂不计入，填 0 表示免收）：")
    ).trim();
    const note = (
      await rl.question(
        order.region
          ? "报价备注（可留空）："
          : "收货地区待确认，请在备注中说明报价适用地区或运费条件：",
      )
    ).trim();
    const details = { currency, products, shipping, tax, serviceFee, note };
    showAmounts(quoteAmounts(details));
    const answer = (
      await rl.question("发布后患者即可查看。输入 Y 发布，回车取消：")
    ).trim();
    if (answer.toUpperCase() === "Y") await quote(order.id, details);
  } finally {
    rl.close();
  }
}

async function run(args) {
  const [command, id, currency, products, shipping, tax, ...options] = args;
  if (["--help", "-h", "help"].includes(command)) {
    console.log(help);
    return;
  }
  if (command === "quote" && args.length >= 6) {
    let serviceFee;
    if (options.at(-2) === "--fee") {
      serviceFee = options.pop();
      options.pop();
    }
    if (options.length > 1 || options[0] === "--fee") throw Error(help);
    return quote(id, {
      currency: currency.toUpperCase(),
      products,
      shipping,
      tax,
      note: options[0],
      serviceFee,
    });
  }
  if (
    command &&
    !(command === "quote" && args.length === 2) &&
    !(command === "list" && args.length === 1)
  )
    throw Error(help);
  const rows = await listInquiries();
  if (command === "quote") {
    const row = rows.find((row) => row.id === id);
    if (!row) throw Error("未找到此询价编号。");
    return interactive(rows, row);
  }
  if (!rows.length) {
    console.log("目前还没有询价。患者在本机商城提交后将显示在这里。");
    return;
  }
  if (command === "list" || !stdin.isTTY) rows.forEach(showInquiry);
  else await interactive(rows);
}

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
