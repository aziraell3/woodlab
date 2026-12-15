import { workbench } from '../data/workbench';
import { PageHeader } from '../components/layout/PageHeader';

/* 만든 가구 — 4회차 홈페이지의 재료 */
export default function WorksPage() {
  const list = workbench.works.slice().sort((a, b) => (a.finishedOn < b.finishedOn ? 1 : -1));

  return (
    <>
      <PageHeader title="만든 가구" sub="내가 만든 가구 · 나무 · 걸린 시간 · 어려웠던 것. 4회차 홈페이지의 재료가 됩니다." />
      {list.length ? (
        <div className="grid">
          {list.map((g) => (
            <div className="card" key={g.name}>
              {g.photo
                ? <img className="photo" src={'/' + g.photo.replace(/^\//, '')} alt={g.name} />
                : <div className="photo">사진 자리<br />「public/images」 폴더에 넣고 workbench.ts 에 파일 이름을 적으면 나옵니다</div>}
              <h2 style={{ marginTop: 10 }}>{g.name}</h2>
              <table>
                <tbody>
                  <tr><td style={{ width: '34%' }}>나무</td><td>{g.wood}</td></tr>
                  <tr><td>끝난 날</td><td>{g.finishedOn}</td></tr>
                  <tr><td>걸린 시간</td><td>{g.duration}</td></tr>
                  <tr><td>어려웠던 것</td><td>{g.hardPart}</td></tr>
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">아직 적은 가구가 없습니다. 클로드에게 「src/data/workbench.ts 의 works 에 [가구 이름] 한 줄 넣어 줘」라고 말하십시오.</div>
      )}
      <div className="tip">「어려웠던 것」이 소개글의 가장 좋은 재료입니다. 3회차에 사진 한 장이면 소개글이 나오는 나만의 스킬을 만듭니다.</div>
    </>
  );
}
