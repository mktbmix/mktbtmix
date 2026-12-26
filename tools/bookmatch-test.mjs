/* اختبار مطابقة أسماء الأصناف (BookMatch) على أصناف BookClac.xlsx الحقيقية
   التشغيل:
     python3 tools/bookmatch-fixture.py
     node tools/bookmatch-test.mjs
*/
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

/* BookMatch.js ملف متصفح — بنحمّله في سياق فيه window */
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'BookMatch.js'), 'utf8'), sandbox);
const BM = sandbox.window.BookMatch;

const fixture = path.join(here, 'bookmatch-fixture.json');
if (!fs.existsSync(fixture)) {
  console.error('مفيش ' + fixture + ' — شغّل: python3 tools/bookmatch-fixture.py');
  process.exit(2);
}
const items = JSON.parse(fs.readFileSync(fixture, 'utf8'));

let pass = 0, fail = 0;
function check(label, ok, detail) {
  if (ok) { pass++; console.log('  ✓ ' + label); }
  else { fail++; console.log('  ✗ ' + label + (detail ? ' — ' + detail : '')); }
}
function byRow(n) { return items.find((i) => i.row === n); }
function match(name, code) { return BM.matchLine({ name, code }, items); }
function show(r) {
  if (r.item) return 'row ' + r.item.row + ' «' + BM.displayName(r.item) + '» [' + r.tier + ']';
  if (r.tie.length) return 'تعادل ' + r.tie.length + ': ' + r.tie.map((i) => 'row ' + i.row + ' «' + BM.displayName(i) + '»').join(' | ');
  return 'غير مطابق (' + r.reason + ')';
}

console.log('\n== 1) مثال المستخدم الأول: «توب فونكس مستوى 1 تاسيس»');
{
  const r204 = byRow(204);
  check('الصنف 204 اسمه في البيانات «القمه فونيكس تاسيس KG1»',
    r204 && r204.rawName === 'القمه فونيكس تاسيس KG1', r204 && r204.rawName);
  const t = BM.titleFor(r204);
  check('الاسم المعروض للصنف 204 = اسمه الحقيقي (مش «توب عام تاسيس»)',
    t.title === 'القمه فونيكس تاسيس KG1' && t.nameMissing === false, t.title);
  check('مفيش صنف في البيانات بيتعرض باسم «توب عام تاسيس»',
    !items.some((i) => BM.titleFor(i).title === 'توب عام تاسيس'));
  const r = match('توب فونكس مستوى 1 تاسيس');
  check('المطابقة ما ترجّعش صنف باسم مولّد فاضي', !r.item || !BM.isPlaceholderName(BM.displayName(r.item)), show(r));
  console.log('    النتيجة: ' + show(r));
}

console.log('\n== 2) مثال المستخدم الثاني: «سلاح حساب ب1»');
{
  const r206 = byRow(206);
  const t = BM.titleFor(r206);
  check('الصنف 206 اسمه في البيانات «بت باي بت ب3 ترم ثاني»',
    r206 && r206.rawName === 'بت باي بت ب3 ترم ثاني', r206 && r206.rawName);
  check('الصنف 206 مايتعرضش باسم «غير محدد حساب ب1»', t.title !== 'غير محدد حساب ب1', t.title);
  check('مفيش أي صنف بيتعرض باسم فيه «غير محدد»',
    !items.some((i) => /غير محدد/.test(BM.titleFor(i).title)));
  const r = match('سلاح حساب ب1');
  check('«سلاح حساب ب1» تتطابق مع الصنف الصح (row 29) مش 206',
    r.item && r.item.row === 29, show(r));
}

console.log('\n== 3) الاسم بالظبط بعد التطبيع (تشكيل + أرقام عربية)');
{
  const r = match('سِلاح عَربي ب١ ترم ثاني');
  check('«سِلاح عَربي ب١ ترم ثاني» = row 28', r.item && r.item.row === 28, show(r));
  const r2 = match('سلاح عربي ب1 ترم ثاني');
  check('«سلاح عربي ب1 ترم ثاني» مطابقة بالظبط', r2.tier === 'exact' && r2.item && r2.item.row === 28, show(r2));
}

console.log('\n== 4) تعادل: نفس الاسم مسجّل مرتين في الشيت');
{
  const r = match('بت باي بت ب3 ترم ثاني');
  check('«بت باي بت ب3 ترم ثاني» بتعادل (أكتر من صنف) بدل ما يختار لوحده',
    !r.item && r.tie.length >= 2, show(r));
}

console.log('\n== 5) اسم مش موجود خالص: ماينفعش يخترع اسم');
{
  const r = match('كشكول ازرق كبير جدا');
  check('«كشكول ازرق كبير جدا» = غير مطابق', !r.item && !r.tie.length, show(r));
}

console.log('\n== 6) صنف ناقص الاسم فعلاً في البيانات');
{
  const fake = { rawName: '', publisher: '', subject: 'حساب', grade: 'ب1' };
  const t = BM.titleFor(fake);
  check('صنف من غير اسم: يتعلّم ناقص الاسم', t.nameMissing === true, JSON.stringify(t));
  check('صنف من غير اسم: مفيش «غير محدد» في العنوان', !/غير محدد/.test(t.title), t.title);
}

console.log('\n== 7) مطابقة بالكود');
{
  const r = match('', '1583');
  check('الكود 1583 = الصنف 204', r.item && r.item.row === 204, show(r));
}

console.log('\n== 8) الأرقام المنطوقة المصرية');
{
  const cases = [
    ['مية واحد وخمسين جنيه وسبعين قرش', 151.7],
    ['سبعة وعشرين', 27],
    ['مية وعشرين جنيه', 120],
    ['تلاتة وتلاتين جنيه وخمسين قرش', 33.5],
    ['ألف وميتين', 1200],
  ];
  cases.forEach(([txt, want]) => {
    const got = BM.arWordsToNumber(txt);
    check('«' + txt + '» = ' + want, got === want, String(got));
  });
}

console.log('\nالنتيجة: ' + pass + ' نجح · ' + fail + ' فشل');
process.exit(fail ? 1 : 0);
