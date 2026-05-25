import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, '..', 'db');

function downloadJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch { reject(new Error('解析失败')); } });
    }).on('error', reject);
  });
}

function saveJson(name, data) {
  const p = path.join(DB_DIR, name);
  fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`✅ ${name} (${Array.isArray(data) ? data.length : data.count || data.articles?.length || data.cases?.length || 'ok'})`);
}

async function main() {
  console.log('=== 下载法律数据 ===\n');

  // 1. LaWGPT 罪名数据 (483个)
  if (!fs.existsSync(path.join(DB_DIR, 'criminal-charges.json'))) {
    console.log('📥 下载罪名数据...');
    const charges = await downloadJson('https://raw.githubusercontent.com/pengxiao-song/LaWGPT/main/resources/criminal_charges.json');
    saveJson('criminal-charges.json', { charges, count: charges.length });
  } else { console.log('✅ criminal-charges.json 已存在'); }

  // 2. 法条数据
  if (!fs.existsSync(path.join(DB_DIR, 'legal-articles.json'))) {
    console.log('📥 下载法条数据...');
    const articles = [
      { id: 'ART-232', title: '《中华人民共和国刑法》第二百三十二条', name: '故意杀人罪', content: '故意杀人的，处死刑、无期徒刑或者十年以上有期徒刑；情节较轻的，处三年以上十年以下有期徒刑。', category: '刑法', chapter: '第四章 侵犯公民人身权利、民主权利罪', keywords: ['故意杀人', '死刑', '无期徒刑'] },
      { id: 'ART-234', title: '《中华人民共和国刑法》第二百三十四条', name: '故意伤害罪', content: '故意伤害他人身体的，处三年以下有期徒刑、拘役或者管制。犯前款罪，致人重伤的，处三年以上十年以下有期徒刑；致人死亡或者以特别残忍手段致人重伤造成严重残疾的，处十年以上有期徒刑、无期徒刑或者死刑。', category: '刑法', chapter: '第四章 侵犯公民人身权利、民主权利罪', keywords: ['故意伤害', '重伤', '轻伤'] },
      { id: 'ART-264', title: '《中华人民共和国刑法》第二百六十四条', name: '盗窃罪', content: '盗窃公私财物，数额较大的，或者多次盗窃、入户盗窃、携带凶器盗窃、扒窃的，处三年以下有期徒刑、拘役或者管制，并处或者单处罚金；数额巨大或者有其他严重情节的，处三年以上十年以下有期徒刑，并处罚金。', category: '刑法', chapter: '第五章 侵犯财产罪', keywords: ['盗窃', '数额较大', '入户盗窃'] },
      { id: 'ART-266', title: '《中华人民共和国刑法》第二百六十六条', name: '诈骗罪', content: '诈骗公私财物，数额较大的，处三年以下有期徒刑、拘役或者管制，并处或者单处罚金；数额巨大或者有其他严重情节的，处三年以上十年以下有期徒刑，并处罚金。', category: '刑法', chapter: '第五章 侵犯财产罪', keywords: ['诈骗', '数额较大'] },
      { id: 'ART-263', title: '《中华人民共和国刑法》第二百六十三条', name: '抢劫罪', content: '以暴力、胁迫或者其他方法抢劫公私财物的，处三年以上十年以下有期徒刑，并处罚金；有下列情形之一的，处十年以上有期徒刑、无期徒刑或者死刑，并处罚金或者没收财产：（一）入户抢劫的；（二）在公共交通工具上抢劫的；（三）抢劫银行或者其他金融机构的；（四）多次抢劫或者抢劫数额巨大的；（五）抢劫致人重伤、死亡的。', category: '刑法', chapter: '第五章 侵犯财产罪', keywords: ['抢劫', '暴力'] },
      { id: 'ART-133', title: '《中华人民共和国刑法》第一百三十三条', name: '交通肇事罪', content: '违反交通运输管理法规，因而发生重大事故，致人重伤、死亡或者使公私财产遭受重大损失的，处三年以下有期徒刑或者拘役；交通运输肇事后逃逸或者有其他特别恶劣情节的，处三年以上七年以下有期徒刑；因逃逸致人死亡的，处七年以上有期徒刑。', category: '刑法', chapter: '第二章 危害公共安全罪', keywords: ['交通肇事', '逃逸'] },
      { id: 'ART-20', title: '《中华人民共和国刑法》第二十条', name: '正当防卫', content: '为了使国家、公共利益、本人或者他人的人身、财产和其他权利免受正在进行的不法侵害，而采取的制止不法侵害的行为，对不法侵害人造成损害的，属于正当防卫，不负刑事责任。', category: '刑法', chapter: '第一章 犯罪和刑罚', keywords: ['正当防卫', '防卫过当'] },
      { id: 'ART-25', title: '《中华人民共和国刑法》第二十五条', name: '共同犯罪', content: '共同犯罪是指二人以上共同故意犯罪。', category: '刑法', chapter: '第一章 犯罪和刑罚', keywords: ['共同犯罪', '共犯'] },
      { id: 'ART-67', title: '《中华人民共和国刑法》第六十七条', name: '自首', content: '犯罪以后自动投案，如实供述自己的罪行的，是自首。对于自首的犯罪分子，可以从轻或者减轻处罚。', category: '刑法', chapter: '第一章 犯罪和刑罚', keywords: ['自首', '坦白'] },
      { id: 'ART-69', title: '《中华人民共和国刑法》第六十九条', name: '数罪并罚', content: '判决宣告以前一人犯数罪的，除判处死刑和无期徒刑的以外，应当在总和刑期以下、数刑中最高刑期以上，酌情决定执行的刑期。', category: '刑法', chapter: '第一章 犯罪和刑罚', keywords: ['数罪并罚', '量刑'] },
      { id: 'ART-72', title: '《中华人民共和国刑法》第七十二条', name: '缓刑', content: '对于被判处拘役、三年以下有期徒刑的犯罪分子，同时符合下列条件的，可以宣告缓刑：（一）犯罪情节较轻；（二）有悔罪表现；（三）没有再犯罪的危险；（四）宣告缓刑对所居住社区没有重大不良影响。', category: '刑法', chapter: '第一章 犯罪和刑罚', keywords: ['缓刑', '悔罪表现'] },
      { id: 'ART-385', title: '《中华人民共和国刑法》第三百八十五条', name: '受贿罪', content: '国家工作人员利用职务上的便利，索取他人财物的，或者非法收受他人财物，为他人谋取利益的，是受贿罪。', category: '刑法', chapter: '第八章 贪污贿赂罪', keywords: ['受贿', '贪污'] },
    ];
    saveJson('legal-articles.json', { articles, count: articles.length });
  } else { console.log('✅ legal-articles.json 已存在'); }

  // 3. 构建 cases-data.json（整合罪名+法条+案例）
  console.log('\n📦 整合 cases-data.json...');
  const charges = JSON.parse(fs.readFileSync(path.join(DB_DIR, 'criminal-charges.json'), 'utf-8')).charges || [];
  const articles = JSON.parse(fs.readFileSync(path.join(DB_DIR, 'legal-articles.json'), 'utf-8')).articles || [];
  const libraryCases = JSON.parse(fs.readFileSync(path.join(DB_DIR, 'cases-library.json'), 'utf-8')).cases || [];

  // 从罪名生成案例条目（取前50个常用罪名）
  const chargeCases = charges.slice(0, 50).map((c, idx) => ({
    id: `CHARGE-${String(idx + 1).padStart(3, '0')}`,
    caseName: `${c.charge} - 法律定义`,
    court: '', caseNo: c.chapter, judgmentDate: '',
    caseText: `${c.charge}，${c.level1}${c.level2 ? '，' + c.level2 : ''}，${c.chapter}`,
    charges: c.charge, result: '', source: 'criminal-charges'
  }));

  // 从法条生成案例条目
  const articleCases = articles.map((a, idx) => ({
    id: `ARTICLE-${String(idx + 1).padStart(3, '0')}`,
    caseName: `${a.name} - ${a.title}`,
    court: '', caseNo: a.title, judgmentDate: '',
    caseText: `${a.name}。${a.content}。关键词：${(a.keywords || []).join('、')}。${a.chapter}`,
    charges: a.name, result: '', source: 'legal-articles'
  }));

  // 从案例库生成
  const libCases = libraryCases.map(c => ({
    id: c.id, caseName: c.caseName, court: c.court, caseNo: c.caseNo, judgmentDate: c.judgmentDate,
    caseText: `${c.caseName}，${c.court}，${c.caseNo}`, charges: '', result: '', source: 'cases-library'
  }));

  const allCases = [...chargeCases, ...articleCases, ...libCases];
  saveJson('cases-data.json', { cases: allCases, count: allCases.length, sources: { charges: chargeCases.length, articles: articleCases.length, library: libCases.length } });

  console.log(`\n=== 数据准备完成 ===`);
  console.log(`总计: ${allCases.length} 条`);
  console.log(`  - 罪名: ${chargeCases.length}`);
  console.log(`  - 法条: ${articleCases.length}`);
  console.log(`  - 案例: ${libCases.length}`);
}

main().catch(e => console.error('错误:', e));
