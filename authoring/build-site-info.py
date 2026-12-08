"""Site notices based on the static app's actual data flows, reviewed 2026-12-03."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATE = '2026년 12월 3일'
DATE_ISO = '2026-12-03'
VERSION = '2.0'
OPERATOR = '산업공학과 26학번 김예준'
EMAIL = 'sprakids@snu.ac.kr'
ROUTES = [('privacy.html', '개인정보처리방침'), ('terms.html', '이용안내·약관'), ('about.html', '자료 출처·운영자'), ('help.html', '학습기록 관리·도움말')]

def footer(top=False):
    links = ''.join(f'<a href="/{route}"' + (' target="_top"' if top else '') + (' class="privacy-link"' if route == 'privacy.html' else '') + f'>{label}</a>' for route, label in ROUTES)
    return f'<div class="policy-footer"><nav aria-label="사이트 안내" data-policy-links>{links}</nav><p class="operator">운영 · {OPERATOR} · <a href="mailto:{EMAIL}">{EMAIL}</a></p><p>개인 학습용 서비스 · 교재와 원자료의 권리는 각 권리자에게 있습니다.</p></div>'

def contact():
    return f'<div class="info-contact"><p><strong>운영자 · 개인정보 보호 담당자</strong></p><p>{OPERATOR}</p><p><a href="mailto:{EMAIL}">{EMAIL}</a></p></div>'

privacy = '''
<div class="info-summary"><div><strong>회원가입 없이 학습</strong><p>이름·학번·전화번호를 입력받는 가입 기능이 없습니다.</p></div><div><strong>학습 기록은 내 브라우저에</strong><p>답안, 강의 메모, 모의고사 기록은 현재 브라우저에 저장합니다.</p></div><div><strong>접속 정보는 별도 안내</strong><p>페이지를 제공하는 Vercel은 네트워크·보안 정보를 처리할 수 있습니다.</p></div></div>
<div class="info-content">
<section id="scope"><h2>1. 적용 범위와 운영자</h2><p>이 방침은 ‘산업공학의 이해 학습’의 교재 1~10장 학습, IE01~IE08 강의별 문제와 ‘혼자서 공부하기’, 전 범위 실전 모의고사, 자료 열람과 안내 페이지에 적용됩니다. 무료 개인 학습 서비스를 운영하면서 어떤 정보가 어디에 저장되는지 안내합니다.</p>''' + contact() + '''</section>
<section id="data"><h2>2. 처리하는 정보와 목적</h2>
<div class="info-table-wrap"><table><thead><tr><th scope="col">구분</th><th scope="col">항목·목적</th><th scope="col">처리 위치·보유 기준</th></tr></thead><tbody>
<tr><th scope="row">혼자서 공부하기</th><td>강의별 마지막 열람 위치, 슬라이드 읽음 표시, 페이지별로 직접 작성한 메모를 저장해 이어서 공부할 수 있습니다.</td><td>현재 주소의 브라우저 저장소. 사이트 데이터를 지울 때까지 보관합니다.</td></tr>
<tr><th scope="row">키워드 학습</th><td>입력한 답안, 채점·직접 확인·오답 기록, 난도와 빈칸 배치 설정. 이어서 학습하고 복습하기 위해 사용합니다.</td><td>현재 사이트 주소의 브라우저 저장소(localStorage). 초기화하거나 사이트 데이터를 삭제할 때까지 저장되며 브라우저 설정에 따라 먼저 지워질 수 있습니다.</td></tr>
<tr id="theme-storage"><th scope="row">화면 설정</th><td>직접 선택한 라이트·다크 모드만 저장합니다. 선택 전에는 기기의 화면 모드를 따릅니다.</td><td>브라우저 저장소의 snu-ie-theme-v1 항목. 사이트 데이터를 삭제할 때까지 보관하며 서버로 전송하지 않습니다.</td></tr><tr><th scope="row">교재 OX / 수업자료 기본, 심화 OX</th><td>선택한 O/X, 풀이 위치, 문제 목록·순서, 선택한 장·단원·범위. 풀이 기록과 무작위 순서를 복원하기 위해 사용합니다.</td><td>같은 브라우저 저장소. 사이트 데이터를 삭제할 때까지 보관하며 서버에 동기화하지 않습니다.</td></tr>
<tr><th scope="row">다지선다</th><td>입력한 선지 조합과 임시 답안, 채점 결과, 풀이 위치·목록·순서·선지 배치, 선택한 단원·범위·선지 표기. 풀이와 입력을 이어가기 위해 사용합니다.</td><td>같은 브라우저 저장소. 사이트 데이터를 삭제할 때까지 보관하며 서버에 동기화하지 않습니다.</td></tr>
<tr><th scope="row">전 범위 실전 모의고사</th><td>출제된 30문항의 번호와 순서, 현재 위치, O/X 답과 제출 여부를 저장합니다. 중단한 시험을 이어 풀고 제출 후 틀린 문제를 복습하는 데 씁니다.</td><td>같은 브라우저에 최근 시험 한 회분을 저장합니다. ‘새 모의고사 풀기’를 누르면 새 시험 기록으로 바뀝니다.</td></tr>
<tr><th scope="row">내보내기·불러오기</th><td>도움말에서 내려받는 통합 JSON에는 저장된 강의 메모와 모의고사 답안도 포함됩니다. 빈칸 노트에서는 개별 JSON을 저장하거나 같은 노트에 불러올 수 있습니다.</td><td>파일 처리는 브라우저 안에서 수행합니다. 다운로드한 파일은 이용자가 직접 삭제할 때까지 기기에 남습니다.</td></tr>
<tr><th scope="row">자발적인 이메일 문의</th><td>회신 이메일 주소, 보낸 사람이 제공한 이름·문의 내용·첨부파일. 문의·권리행사·오류 신고를 처리하기 위해 사용합니다.</td><td>운영자가 사용하는 이메일함. 문의 처리가 끝나면 지체 없이 삭제하며, 법령상 보관이 필요한 경우 해당 근거와 기간에 따라 구분하여 보관합니다.</td></tr>
<tr><th scope="row">웹 접속</th><td>IP 주소, 요청한 페이지나 자료의 주소, 요청 시각, 브라우저 정보 등 웹 요청에 수반되는 기술 정보. 페이지 전송·보안·장애 대응에 사용될 수 있습니다.</td><td>호스팅 제공자 Vercel의 인프라. 아래 호스팅 안내와 제공자의 보관 기준을 확인해 주세요.</td></tr>
</tbody></table></div>
<p>사이트에는 회원가입, 결제, 댓글·게시판, 위치·카메라·마이크 요청 기능이 없습니다. 답안을 외부 AI에 보내거나 AI로 의미를 판단하는 기능도 없습니다. 채점은 브라우저에서 등록된 정답과 규칙을 비교하는 학습 보조 기능입니다.</p></section>
<section id="hosting"><h2>3. 호스팅·외부 서비스와 국외 처리</h2><p>사이트 파일, 강의 슬라이드, 교재 이미지와 PDF는 <strong>Vercel Inc.</strong>를 통해 전송됩니다. 이 과정에서 접속 기술 정보가 Vercel에 전달됩니다. 예를 들어 IE08의 45쪽을 열면 해당 강의와 페이지를 가리키는 요청이 발생합니다. 풀이 중 선택한 답과 개인 메모는 이 요청에 담지 않습니다.</p>
<dl><dt>제공자·연락처</dt><dd>Vercel Inc. · 미국 소재 · <a href="mailto:privacy@vercel.com">privacy@vercel.com</a></dd><dt>처리 목적·시점·방법</dt><dd>사이트 접속 시 네트워크 요청을 통한 콘텐츠 제공, 서비스 운영·보안 및 장애 대응.</dd><dt>처리 국가</dt><dd>Vercel은 미국과 서비스를 운영하는 다른 국가에서 정보를 처리할 수 있다고 안내합니다. 실제 요청의 처리 위치는 제공자의 네트워크 운영에 따라 달라집니다.</dd><dt>보유·삭제 기준</dt><dd>Vercel은 서비스 제공·법적 의무 등 목적에 필요한 기간 동안 보관하고, 필요가 없어지면 삭제·익명화한다고 안내합니다. 이 사이트에 적용되는 접속 로그의 개별 보관 일수는 확인되지 않았습니다.</dd></dl>
<p>접속 정보 처리를 원하지 않으면 사이트 접속을 종료할 수 있습니다. 웹페이지 제공에 필요한 네트워크 전송만 따로 끄고 이 사이트를 이용하는 기능은 없습니다. 관련 요청은 운영자 또는 Vercel에 문의할 수 있습니다. <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel 개인정보 안내</a> / <a href="https://vercel.com/legal/dpa" target="_blank" rel="noopener noreferrer">Vercel 데이터 처리 부속약정</a></p>
<p>운영자는 학습 기록을 광고·마케팅 목적으로 제3자에게 판매·제공하지 않습니다. 사이트에 별도의 광고, 방문 분석, 세션 녹화 SDK를 설치하지 않았습니다. 외부 링크나 이메일 앱을 직접 열면 해당 서비스의 개인정보 처리 기준이 적용됩니다.</p></section>
<section id="storage"><h2>4. 쿠키와 브라우저 저장소</h2><p>학습 기능은 쿠키를 직접 설정하는 대신 localStorage를 사용합니다. 이 저장소는 탭을 닫아도 남을 수 있습니다. 같은 주소·같은 브라우저 프로필에서 다시 열 때 기록을 읽으며, 다른 기기·브라우저·사이트 주소로 자동 이동하지 않습니다.</p><p>브라우저에서 저장소를 제한하면 자동 저장·복원이 동작하지 않을 수 있습니다. 현재 저장된 기록 확인과 파일 내려받기, 삭제 방법은 <a href="/help.html#records">학습기록 관리</a>에서 확인할 수 있습니다.</p></section>
<section id="rights"><h2>5. 확인·수정·삭제와 권리행사</h2><p>이용자는 답안을 직접 수정하고, 빈칸 노트와 퀴즈에서는 선택한 범위의 답안을 지울 수 있습니다. 강의 메모는 해당 페이지에서 내용을 비우고, 읽음 표시는 다시 눌러 해제합니다. 모든 학습기록과 화면 설정을 함께 지우는 방법은 <a href="/help.html#delete">기록 수정과 삭제</a>에서 확인하세요. 현재 브라우저의 기록을 JSON으로 내려받을 수도 있습니다. 운영자는 기기 안의 기록에 원격으로 접근하거나 삭제·복구할 수 없습니다.</p><p>운영자가 받은 문의 등 보유 정보에 대해서는 열람, 정정·삭제, 처리정지 또는 동의 철회를 위 문의 이메일로 요청할 수 있습니다. 대리인을 통한 요청도 가능하며, 요청 확인에 필요한 최소한의 정보만 확인합니다. 법령에 따른 제한이나 보관 의무가 있다면 그 이유를 안내합니다.</p><p>브라우저 저장소의 항목을 제거하면 그 기록을 더 이상 읽지 않습니다. 내려받은 JSON 파일과 브라우저·기기 백업은 별도로 남을 수 있으므로 이용자가 함께 관리해야 합니다.</p></section>
<section id="security"><h2>6. 보호 조치</h2><p>공개 사이트는 HTTPS로 제공하며, 학습 기록용 서버 데이터베이스를 운영하지 않고 외부 전송을 줄이는 구조로 구성했습니다. 브라우저 기능 권한과 외부 사이트에 전달되는 참조 정보도 제한합니다.</p><p>브라우저 저장소 자체를 사이트가 별도로 암호화하지는 않습니다. 같은 기기·브라우저 프로필을 사용하는 사람은 기록에 접근할 수 있으므로 공용 기기에서는 학습을 마친 뒤 해당 사이트의 데이터를 삭제해 주세요.</p></section>
<section id="changes"><h2>7. 방침 변경과 문의</h2><p>이 방침은 <time datetime="2026-12-03">2026년 12월 3일</time>부터 적용됩니다. 이번 개정에서는 수업자료 기본/심화 OX, 사례형 다지선다, 강의 메모, 실전 모의고사와 통합 파일에 담기는 항목을 명시했습니다. <a href="/notices/2026-10-23/privacy.html">이전 개인정보처리방침 보기 (2026년 10월 23일)</a>. 처리 항목, 외부 서비스, 보관 방식이 바뀌면 이 페이지에 변경 내용과 시행일을 안내합니다. 필요한 동의가 있다면 새 처리를 시작하기 전에 별도로 받겠습니다.</p><p>개인정보 관련 문의는 <a href="mailto:sprakids@snu.ac.kr">sprakids@snu.ac.kr</a>로 보내 주세요. 공적 상담·권리행사 안내는 <a href="https://www.privacy.go.kr/" target="_blank" rel="noopener noreferrer">개인정보 포털 ↗</a>에서 확인할 수 있습니다.</p><p class="small">관련 자료 <a href="https://www.privacy.go.kr/front/bbs/bbsList.do?bbsNo=BBSMSTR_000000000049" target="_blank" rel="noopener noreferrer">개인정보보호위원회 안내서</a>, <a href="https://www.law.go.kr/법령/개인정보보호법/제30조" target="_blank" rel="noopener noreferrer">개인정보 보호법 제30조</a>. 실제 서비스의 동작과 제공자 공개 자료를 기준으로 작성했습니다.</p></section>
</div>'''

terms = '''<div class="info-content">
<section><h2>1. 서비스의 목적</h2><p>‘산업공학의 이해 학습’은 산업공학 개념을 복습하기 위한 무료 개인 학습 보조 서비스입니다. 교재 1~10장과 IE01~IE08 수업자료를 바탕으로 빈칸, OX, 다지선다를 제공합니다. <a href="/lectures.html">혼자서 공부하기</a>에서 슬라이드 순서에 따라 해설과 예시를 읽고 <a href="/lecture-exam.html">전 범위 실전 모의고사</a>에서 복습할 수 있습니다. 산업공학과 26학번 김예준이 개인적으로 운영합니다.</p></section>
<section><h2>2. 학습 자료와 채점</h2><p>노트와 퀴즈는 제공된 자료를 학습용으로 정리한 것입니다. 수업의 시험 범위와 평가 기준은 담당 교원의 공지를 확인해 주세요. 교재 문제의 근거는 인쇄 쪽수로, 수업자료 문제의 근거는 강의 코드와 PDF 슬라이드 번호로 확인할 수 있습니다.</p><p>자동 채점은 등록된 정답·대체 표현과 규칙을 비교합니다. 표현이 다양할 수 있는 긴 답안은 모범답안과 비교하여 직접 판단할 수 있습니다. 역사적 분류, 예시 수치, 교재 문구의 주의사항은 해당 항목의 설명을 확인해 주세요.</p><p>수업자료 심화 OX에는 조건을 바꾼 사례, 계산, 표와 그래프 해석이 포함됩니다. 사례형 다지선다는 옳은 선지를 모두 골라야 정답입니다. 실전 모의고사는 30문항에 O 또는 X로 답한 뒤 제출하면 한 번에 채점합니다. 결과 화면에서 틀린 문제를 복습하거나 전체 해설을 볼 수 있습니다.</p></section>
<section><h2>3. 학습기록 관리</h2><p>학습 기록은 현재 사이트 주소의 브라우저 저장소에 남습니다. 계정·클라우드 동기화·운영자 측 복구 기능은 없습니다. 브라우저 정리, 비공개 모드 종료, 주소·기기 변경 등에 따라 기록이 이어지지 않을 수 있으므로 필요한 기록은 파일로 보관해 주세요.</p><p>초기화 버튼은 화면에 안내된 범위의 기록을 지웁니다. ‘1~4장 통합’의 전체 초기화는 네 장의 키워드 기록을 함께 지웁니다. 실전 모의고사에서 새 시험을 시작하면 직전 시험의 답안과 복습 목록이 교체됩니다. 강의 메모나 모의고사 답안을 보관하려면 도움말에서 전체 학습기록을 내려받으세요. 자세한 방법은 <a href="/help.html#records">학습기록 관리</a>를 확인해 주세요.</p></section>
<section><h2>4. 자료의 권리와 이용</h2><p>교재 원문과 이미지, 강의 PDF와 슬라이드 속 도표의 권리는 각 권리자에게 있습니다. 교재와 강의자료를 복제하거나 재배포하려면 해당 권리자의 이용 조건을 확인해 주세요.</p><p>권리를 침해하는 재배포, 개인정보를 포함한 자료의 무단 공개, 서비스의 정상 동작을 방해하는 행위를 삼가 주세요. 저작권·삭제 요청은 <a href="/about.html#contact">운영자 문의</a>로 접수할 수 있습니다.</p></section>
<section><h2>5. 변경·중단과 책임</h2><p>자료 보완, 오류 수정, 호스팅 상황에 따라 서비스 내용이 변경되거나 일시 중단될 수 있습니다. 학습 기록이나 자료 이용에 영향을 주는 중요한 변경은 가능한 범위에서 사이트에 안내합니다.</p><p>이용자의 권리와 운영자의 책임에는 관계 법령을 적용합니다. 서비스 이용 중 문제나 잘못된 설명을 발견하면 페이지 주소와 함께 알려 주세요.</p></section>
<section><h2>6. 운영자와 적용일</h2>''' + contact() + '''<p>이 안내와 약관은 <time datetime="2026-12-03">2026년 12월 3일</time>부터 적용됩니다. 이번 개정에는 수업자료 학습과 실전 모의고사의 채점, 기록 교체, 강의자료 이용 범위를 반영했습니다. <a href="/notices/2026-10-23/terms.html">이전 이용안내와 약관 보기 (2026년 10월 23일)</a>. 개정 시 적용일과 주요 변경 사항을 이 페이지에 표시합니다. 개인정보에 관한 사항은 <a href="/privacy.html">개인정보처리방침</a>에서 별도로 안내합니다.</p></section>
</div>'''

about = '''<div class="info-content">
<section id="operator"><h2>운영자 소개</h2><p><strong>산업공학과 26학번 김예준</strong>이 운영하는 개인 학습 사이트입니다. 서울대학교 「산업공학의 이해」(406.434)를 공부하며 교재와 수업자료의 근거를 바로 찾아볼 수 있도록 만들었습니다.</p><p>과목 번호 406.434는 수강생이 교과목을 식별할 수 있도록 표시했습니다. 학습 해설과 퀴즈는 운영자가 구성합니다.</p></section>
<section id="sources"><h2>교재와 장별 빈칸 노트</h2><p>교재 학습은 『산업경영공학 시스템 접근』과 장별 키워드 빈칸노트를 바탕으로 구성했습니다. 아래 범위는 교재 보기에서 열 수 있는 인쇄 쪽수입니다.</p>
<div class="info-table-wrap"><table><thead><tr><th scope="col">학습 묶음</th><th scope="col">내용과 교재 범위</th></tr></thead><tbody>
<tr><th scope="row"><a href="/#1-4">1~4장 통합</a></th><td>1장 산업공학의 기본 23–43쪽 · 2장 산업공학과 시스템 접근 47–58쪽 · 3장 산업시스템의 구조와 분석 65–88쪽 · 4장 경영시스템의 구조와 설계 93–127쪽</td></tr>
<tr><th scope="row"><a href="/#5">5장</a></th><td>제조시스템의 설계 · 133–161쪽</td></tr>
<tr><th scope="row"><a href="/#6">6장</a></th><td>서비스시스템의 설계 · 165–189쪽</td></tr>
<tr><th scope="row"><a href="/#7">7장</a></th><td>경제성 분석 · 195–241쪽</td></tr>
<tr><th scope="row"><a href="/#8-9">8~9장 통합</a></th><td>8장 수리적 분석 249–262쪽 · 9장 통계적 분석 267–295쪽</td></tr>
<tr><th scope="row"><a href="/#10">10장</a></th><td>인적자원관리 · 303–353쪽</td></tr>
</tbody></table></div>
<p>교재 빈칸과 퀴즈는 해당 장의 정의, 유형, 공식에 근거해 작성했습니다. ‘공식 적용 연습’에는 계산을 연습할 수 있도록 조건을 바꾼 문제도 있습니다. <a href="/textbook.html?chapter=1-4&amp;page=23">교재 열기</a></p></section>
<section id="lectures"><h2>교과목 강의자료 IE01~IE08</h2><p>‘혼자서 공부하기’ 해설과 강의별 문제에 사용한 PDF입니다. 슬라이드 번호는 표지를 1장으로 세며, IE03은 통합본과 Part 1을 따로 열 수 있습니다.</p>
<div class="info-table-wrap"><table><thead><tr><th scope="col">강의</th><th scope="col">자료명과 원본 보기</th></tr></thead><tbody>
<tr><th scope="row">IE01</th><td>산업공학의 정의 및 역사<br><a href="/textbook.html?lecture=ie01&amp;page=1">IE01-Definition.pdf</a> (28장)</td></tr>
<tr><th scope="row">IE02</th><td>기업업무의 이해 및 전략기획<br><a href="/textbook.html?lecture=ie02&amp;page=1">IE02-Strategy.pdf</a> (22장)</td></tr>
<tr><th scope="row">IE03</th><td>문제해결과정 및 수리적 모델<br><a href="/textbook.html?lecture=ie03&amp;page=1">IE03-Problem-Solving.pdf</a> (50장)</td></tr>
<tr><th scope="row">IE03 Part 1</th><td>문제해결과정 Part 1<br><a href="/textbook.html?lecture=ie03-part1&amp;page=1">IE03-Problem-Solving-Part1.pdf</a> (9장)</td></tr>
<tr><th scope="row">IE04</th><td>경제성공학 및 금융공학<br><a href="/textbook.html?lecture=ie04&amp;page=1">IE04-Economy.pdf</a> (32장)</td></tr>
<tr><th scope="row">IE05</th><td>인간공학 및 작업관리<br><a href="/textbook.html?lecture=ie05&amp;page=1">IE05-Human_Factors.pdf</a> (45장)</td></tr>
<tr><th scope="row">IE06</th><td>제품 설계 및 개발<br><a href="/textbook.html?lecture=ie06&amp;page=1">IE06-Product-Develop.pdf</a> (49장)</td></tr>
<tr><th scope="row">IE07</th><td>생산시스템 설계<br><a href="/textbook.html?lecture=ie07&amp;page=1">IE07-Production-System.pdf</a> (40장)</td></tr>
<tr><th scope="row">IE08</th><td>생산 및 운영관리<br><a href="/textbook.html?lecture=ie08&amp;page=1">IE08-OM.pdf</a> (58장)</td></tr>
</tbody></table></div>
<p><a href="/lectures.html">혼자서 공부하기</a>에서 슬라이드를 강의 순서대로 읽고, 각 페이지의 개념 해설과 근거를 확인할 수 있습니다. 주제에 따라 교재 관련 쪽, 계산 과정, 도표 또는 조작 가능한 모형을 함께 제공합니다.</p>
<p><a href="/lecture-practice.html">수업자료 퀴즈</a>는 강의 개념을 복습하기 위해 만든 예상 문제입니다. 사례의 회사, 수량, 비용 등은 조건을 바꿔 출제할 수 있습니다. 해설의 슬라이드 링크를 열면 판단에 쓰인 원리와 정의를 확인할 수 있습니다. <a href="/lecture-exam.html">실전 모의고사</a>는 같은 심화 OX 문제은행에서 출제합니다.</p></section><section id="design-sources"><h2>디자인과 글꼴 출처</h2><p>상단 메뉴와 글꼴은 <a href="https://cba.snu.ac.kr/" target="_blank" rel="noopener">서울대학교 경영대학 홈페이지</a>를 참고했습니다. 로고에는 운영자가 제공한 <a href="https://ie.snu.ac.kr/" target="_blank" rel="noopener">서울대학교 산업공학과</a> 이미지를 사용하며, 이 사이트는 학생 개인이 운영하는 학습용 서비스입니다.</p><p>제목에는 Gmarket Sans Bold, 본문에는 Noto Sans KR, 일부 영문·숫자에는 Montserrat를 사용합니다. 글꼴은 사이트에서 직접 제공하며 외부 글꼴 서버로 접속하지 않습니다. Noto Sans KR은 한글 전체와 사이트에서 사용하는 문자 위주로 용량을 줄였습니다.</p><p class="small">글꼴 이용조건은 다음 링크에서 확인할 수 있습니다. <a href="/assets/fonts/GmarketSans-LICENSE.txt">Gmarket Sans</a> · <a href="/assets/fonts/NotoSansKR-OFL.txt">Noto Sans KR</a> · <a href="/assets/fonts/Montserrat-OFL.txt">Montserrat</a></p></section><section id="copyright"><h2>저작권과 정정 안내</h2><p>교재 원문·스캔 이미지와 원자료의 저작권은 각 권리자에게 있습니다. 복제, 재배포, 상업적 이용은 해당 자료의 이용 조건과 권리자의 허락 범위를 따라 주세요.</p><p>권리자이거나 적법한 대리인으로서 수정·삭제를 요청하시려면 해당 페이지 주소, 대상 자료, 요청 사유와 회신 연락처를 알려 주세요. 확인 후 필요한 조치를 하겠습니다. 출처가 불분명하거나 설명이 잘못된 부분도 같은 경로로 알려 주세요.</p></section>
<section id="contact"><h2>문의·오류 신고</h2>''' + contact() + '''<p>개인정보 문의, 자료의 오류·정정, 저작권·삭제 요청을 위 이메일로 받습니다. 교재 문제는 장과 인쇄 쪽수, 수업자료 문제는 강의 코드와 슬라이드 번호를 알려 주세요. 무작위로 출제된 문항은 문제 문장이나 해당 선지를 함께 보내 주시면 찾기 쉽습니다.</p><p>입력 문제는 기기와 브라우저, 어떤 키를 눌렀을 때 발생했는지 알려 주세요. 이름·학번 등 추가 개인정보나 전체 학습기록 파일은 문제 확인에 필요하지 않다면 보내지 않으셔도 됩니다.</p><p class="small">이메일 링크는 이용자의 메일 앱을 엽니다. 사이트 안에서 문의 내용을 작성·전송하는 양식은 운영하지 않습니다.</p></section>
</div>'''

help_page = '''<div class="info-content">
<section id="start"><h2>어디서부터 공부할까요?</h2><ul>
<li><a href="/textbook-study.html">교재 빈칸과 퀴즈</a>에서 1~4장 통합, 5장, 6장, 7장, 8~9장 통합, 10장 중 학습할 범위를 고르세요. 쪽수 링크를 누르면 해당 교재 페이지가 열립니다.</li>
<li><a href="/lectures.html">혼자서 공부하기</a>에서 주제를 고르면 슬라이드 순서대로 원본과 해설을 읽을 수 있습니다. ‘읽음 표시’로 진도를 남기고, 메모에 슬라이드 번호를 선택해 풀이를 적을 수 있습니다. 모바일에서는 상단 강의 탭을 좌우로 밀어 이동하세요.</li>
<li><a href="/lecture-practice.html">강의별 문제</a>에서 IE01~IE08 중 한 강의를 고르면 빈칸, 기본 OX, 심화 OX, 사례형 다지선다를 풀 수 있습니다. 강의 빈칸은 ‘전체 개념 트리’로 열리며, 단원 이름을 누르면 그 단원만 볼 수 있습니다. 계산과 자료 해석 문제가 있는 강의는 심화 OX의 ‘학습 범위’에서 따로 골라 풀 수 있습니다.</li>
</ul><p>교재와 강의자료는 보기 화면에서 배율을 1~200%로 조정하거나 ‘폭 맞춤’으로 되돌릴 수 있습니다. 교재는 인쇄 쪽수, 강의자료는 표지를 포함한 PDF 슬라이드 번호를 사용합니다.</p></section>
<section id="exam"><h2>전 범위 실전 모의고사</h2><ol>
<li><a href="/lecture-exam.html">실전 모의고사</a>를 열면 IE01~IE08에서 섞은 OX 30문항이 나옵니다. 각 문항에서 O 또는 X를 선택하면 답안 작성 수가 올라갑니다.</li>
<li>‘전체 답안지’를 펼쳐 번호를 누르면 원하는 문항으로 이동합니다. 제출 전에는 답을 바꿀 수 있고, 같은 브라우저에서 다시 열면 이어서 풀 수 있습니다.</li>
<li>30문항을 모두 작성하고 ‘답안 제출’을 누르면 한 번에 채점합니다. ‘틀린 문제’에서 틀린 표현과 판정 근거를 확인하거나, ‘전체 해설’에서 모든 문항의 강의 슬라이드를 열어 보세요.</li>
</ol><p>‘새 모의고사 풀기’를 누르면 직전 회차의 답안과 복습 목록을 새 시험으로 교체합니다. 보관할 회차는 먼저 <a href="#records">전체 학습기록을 내려받으세요</a>.</p></section>
<section id="keyboard"><h2>키보드 단축키</h2><div class="info-table-wrap"><table><thead><tr><th scope="col">화면</th><th scope="col">동작</th></tr></thead><tbody><tr><th scope="row">키워드 학습</th><td><kbd>Enter</kbd> 채점 후 다음 칸 · <kbd>Shift</kbd> + <kbd>Enter</kbd> 이전 칸 · 입력칸 밖의 <kbd>C</kbd> 정답 표시·숨김</td></tr><tr><th scope="row">긴 문장 입력</th><td><kbd>Enter</kbd> 줄바꿈 · <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Enter</kbd> 채점 후 다음 칸</td></tr><tr><th scope="row">연습용 OX (기본/심화)</th><td><kbd>O</kbd> / <kbd>X</kbd> 또는 <kbd>1</kbd> / <kbd>2</kbd> 답 선택 · <kbd>←</kbd> / <kbd>→</kbd> 문제 이동 · 답 선택 후 <kbd>Enter</kbd> 다음 문제</td></tr></tbody></table></div><p>한글 조합 중으로 감지된 Enter는 이동·채점에서 제외합니다. 한글 조합이 끝난 뒤 별도의 Enter로 이동해 주세요. 키 입력이 다르게 동작하면 기기·브라우저와 재현 방법을 <a href="/about.html#contact">운영자에게 알려 주세요</a>.</p></section>
<section id="multi-help"><h2>다지선다 입력과 채점</h2><p id="multi-click-help">선지 카드나 체크칸을 누르면 선택·해제되며 입력칸에도 같은 조합이 표시됩니다. 직접 입력한 조합도 체크칸에 반영됩니다. 선지의 출처 링크를 누르면 교재나 강의 슬라이드가 열립니다. 선택 후 채점하기를 누르며, 채점한 선지는 다시 풀기를 누른 뒤 바꿀 수 있습니다. 키보드로는 Tab으로 체크칸에 이동한 뒤 Space로 선택할 수 있습니다.</p><p>각 문제의 다섯 선지 중 옳은 것을 모두 눌러 선택하거나 입력합니다. ㄱㄴㄷ과 123은 같은 조합이며, ㄷ ㄱ처럼 순서를 바꾸거나 띄어 써도 됩니다. 선지 표기는 한글·숫자 중 바꿀 수 있습니다. 같은 선지의 중복 입력이나 1~5 밖의 기호는 입력 오류로 안내하며 풀이로 집계하지 않습니다.</p><p>입력칸에서 Enter 또는 채점하기를 누르면 정답 조합, 빠뜨린 선지, 제외할 선지와 다섯 선지의 참·거짓 및 출처를 확인할 수 있습니다. 정답 개수는 1~4개이며 정확히 일치해야 정답입니다. 수업자료 다지선다에서는 하나의 사례에 대한 다섯 설명을 판단합니다. 같은 사례도 비용, 수요 같은 조건이 바뀌면 답이 달라집니다. 선지별 출처가 다를 수 있으므로 각 쪽수를 확인하세요.</p><p>문제를 열거나 이전·다음 이동, 문제 번호 이동, 다시 풀기로 다시 표시할 때마다 선지를 새로 섞습니다. 채점 결과를 보거나 선지 표기만 바꾸는 동안에는 현재 배치를 유지합니다. 답안은 선지 내용에 연결해 저장하므로 순서가 바뀌어도 정답·오답 기록은 유지되며, 이전 선택과 초안은 새 번호에 맞춰 표시됩니다. 입력 중에는 답안을 가공하지 않으며 한글 조합 중 Enter는 채점에서 제외합니다.</p></section>
<section id="theme-help"><h2>화면 모드</h2><p>이 도움말이나 메인 화면 상단의 다크 모드 스위치로 화면 모드를 바꿀 수 있습니다. 휴대폰의 ‘혼자서 공부하기’ 화면에는 로고와 강의 탭만 표시되며 같은 화면 설정이 적용됩니다. 처음에는 기기의 설정을 따르며, 직접 선택한 뒤에는 이 브라우저에서 선택을 유지합니다. 키워드·OX·다지선다·교재·안내 페이지에 같은 모드를 적용합니다. 교재 이미지는 원본 색상을 유지합니다. 기기의 동작 줄이기를 켜면 전환 애니메이션을 줄입니다.</p></section><section id="records"><h2>내 학습기록 확인·내려받기</h2><p>이 브라우저에 저장한 교재 및 수업자료 답안, 강의별 읽음 표시와 메모, 최근 모의고사의 답안을 한 파일로 내려받을 수 있습니다. 저장된 항목이 있는 학습 방식만 파일에 들어갑니다. 라이트/다크 모드 설정은 포함하지 않습니다.</p><details><summary>학습 방식별 저장 상태 보기</summary><div class="info-table-wrap"><table><caption class="small">현재 브라우저의 저장 상태</caption><thead><tr><th scope="col">학습 기록</th><th scope="col">상태</th></tr></thead><tbody id="record-list"><tr><td colspan="2">JavaScript를 켜면 현재 저장 상태를 확인할 수 있습니다.</td></tr></tbody></table></div></details><button type="button" id="download-records" class="info-button" disabled>전체 학습기록 JSON 내려받기</button><p id="record-status" class="info-status" role="status" aria-live="polite">기록을 확인하고 있습니다.</p><p class="small"><strong>복원을 위해 보관할 때</strong>는 해당 빈칸 노트 하단의 ‘학습기록 저장’으로 개별 파일을 받은 뒤, 같은 노트에서 ‘학습기록 불러오기’를 선택하세요. 여기서 받는 전체 JSON은 열람과 보관용이며 사이트에서 통째로 복원할 수 없습니다. 다른 사람에게 전달하면 파일 속 개인 메모와 답안도 함께 전달됩니다.</p></section>
<section id="delete"><h2>기록 수정·삭제</h2><ul><li id="quiz-retry-help"><strong>OX·다지선다 다시 풀기:</strong> 문제 상단의 ‘이 문제 다시 풀기’는 해당 답안·초안만 지웁니다. 출제 설정의 ‘전체 다시 풀기’는 현재 장 묶음을, ‘선택 단원 다시 풀기’는 선택한 단원의 전체 문항을 다시 시작합니다. 확인 창에서 범위와 기록 수를 확인한 뒤 실행하며, 취소하면 기록을 유지합니다. 실행 후 학습 범위는 전체 문제로 바뀌고 문제 순서·선지 표기 설정은 유지됩니다. 다른 단원·장과 다른 학습 방식의 기록은 유지됩니다.</li><li><strong>답안 수정:</strong> 키워드 입력칸에서 직접 고칩니다. OX와 다지선다는 답을 제출한 뒤 ‘이 문제 다시 풀기’로 해당 답을 지우고 다시 답할 수 있습니다.</li><li><strong>키워드 답안 초기화:</strong> 노트의 ‘현재 범위 비우기’ 또는 ‘처음부터 다시 연습’에서 삭제 범위를 확인하고 실행합니다. ‘1~4장 통합’ 전체 초기화는 네 장 답안에, ‘8~9장 통합’ 전체 초기화는 두 장 답안에 함께 적용됩니다. 난도 설정 등은 남을 수 있습니다.</li><li><strong>강의 메모와 진도</strong>는 해당 페이지에서 메모를 비우거나 ‘읽음 표시’를 다시 눌러 수정합니다. <strong>실전 모의고사</strong>는 제출 전 답을 바꿀 수 있고 채점 후에는 새 시험을 시작할 수 있습니다.</li><li><strong>이 사이트의 기록과 설정을 모두 삭제하려면</strong> 이 사이트가 열린 다른 탭을 먼저 닫고, 브라우저 설정의 사이트 데이터 관리에서 현재 도메인 <strong>snu-ie-406-434-note.vercel.app</strong>의 데이터를 삭제합니다. 브라우저와 버전에 따라 메뉴 이름이 다를 수 있습니다. 다른 사이트의 데이터까지 지울 필요는 없습니다.</li><li><strong>내려받은 파일:</strong> 사이트 데이터 삭제와 별개입니다. 다운로드 폴더·기기 백업에 남은 JSON 파일은 직접 삭제해 주세요.</li></ul><p>서버에 학습 기록 사본이 없으므로 운영자는 삭제한 기록을 복구할 수 없습니다. 공용 기기나 비공개 모드에서는 특히 필요한 기록을 먼저 파일로 보관해 주세요.</p></section>
<section id="faq"><h2>자주 묻는 질문</h2><details><summary>기기나 브라우저를 바꾸면 기록이 이어지나요?</summary><p>자동으로 이어지지 않습니다. 같은 기기라도 브라우저 프로필이나 사이트 주소가 다르면 저장 공간이 다릅니다. 예전 주소 ie-ch10-keyword-notes.vercel.app의 기록도 현재 주소와 별도입니다.</p></details><details><summary>연습 문제를 다시 섞으면 기존 답안도 지워지나요?</summary><p>OX와 다지선다의 순서 변경과 다시 섞기는 답안을 지우지 않습니다. 단원 순서 모드로 돌아가도 기존 답안은 남습니다. 실전 모의고사에서 새 시험을 시작하면 직전 회차의 기록을 교체합니다.</p></details><details><summary>교재가 비어 보이면 어떻게 하나요?</summary><p>‘다시 시도’를 눌러 보고, 연결 상태를 확인해 주세요. 계속 열리지 않으면 ‘원본 화질 PDF로 열기’를 이용할 수 있습니다. 통합 교재의 다음·이전 쪽은 노트에 포함된 장 범위 사이를 이어서 이동합니다.</p></details><details><summary>개인정보나 자료 오류는 어디로 문의하나요?</summary><p><a href="mailto:sprakids@snu.ac.kr">sprakids@snu.ac.kr</a>로 문의해 주세요. 운영자는 산업공학과 26학번 김예준입니다.</p></details></section>
</div>'''

pages = {
    'privacy.html': ('개인정보처리방침', '학습 기록과 접속 정보가 어디에서 어떻게 처리되는지 안내합니다.', privacy),
    'terms.html': ('이용안내·약관', '학습 도구의 역할, 기록 관리와 자료 이용에 관한 기준입니다.', terms),
    'about.html': ('자료 출처·운영자', '이 사이트를 운영하는 사람과 학습 자료의 기준을 소개합니다.', about),
    'help.html': ('학습기록 관리·도움말', '입력 방법부터 기록 보관·삭제, 자주 묻는 질문까지 확인하세요.', help_page),
}
for route, (title, lead, body) in pages.items():
    nav = ''.join(f'<a href="/{r}"' + (' aria-current="page"' if r == route else '') + f'>{label}</a>' for r, label in ROUTES)
    date_label = '시행일' if route in ('privacy.html', 'terms.html') else '안내 기준일'
    html = f'''<!doctype html><html lang="ko">
<head>
<script src="/campus-theme.js"></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#19398a">
<meta name="description" content="{lead}">
<title>{title} · 산업공학의 이해 학습</title>
<link rel="stylesheet" href="/site-info.css">
<script defer src="/site-info.js"></script>
<link rel="stylesheet" href="/campus.css">
<link rel="stylesheet" href="/campus-effects.css">
<script defer src="/campus-effects.js"></script>
<script defer src="/campus-navigation.js"></script>
<link rel="stylesheet" href="/campus-theme.css">
<script defer src="/campus-curves.js"></script>
</head>
<body class="info-page campus-info">
<a class="info-skip" href="#main-content">본문 바로가기</a>
<header class="info-header">
<a class="brand campus-logo-link" href="/" aria-label="메인 화면으로 이동"><span class="campus-logo-art"><img class="campus-brand-logo" src="/assets/snu-ie-logo.jpg" width="210" height="70" alt="서울대학교 산업공학과"><img class="campus-brand-logo campus-logo-dark" src="/assets/snu-ie-logo-dark.png" width="210" height="70" alt="" aria-hidden="true"></span><span class="campus-brand-caption">산업공학의 이해 학습</span></a>
<nav aria-label="학습 화면"><a href="/">메인</a><a href="/#1-4">키워드 학습</a><a href="/quiz.html?chapter=1-4">OX 퀴즈</a><a href="/multi.html?chapter=1-4">다지선다</a></nav>
<button type="button" class="theme-toggle" role="switch" aria-checked="false" aria-label="다크 모드" data-theme-toggle title="다크 모드로 전환"><span class="theme-label" aria-hidden="true">다크 모드</span><span class="theme-track" aria-hidden="true"><span class="theme-knob"></span></span></button>
</header>
<main class="info-main" id="main-content">
<h1>{title}</h1>
<p class="info-lead">{lead}</p>
<p class="info-date">{date_label} <time datetime="{DATE_ISO}">{DATE}</time> / 버전 {VERSION}</p>
<nav class="info-nav" aria-label="안내 페이지">{nav}</nav>{body}{footer()}</main></body></html>'''
    (ROOT / route).write_text(html + '\n', encoding='utf-8')

# Static footer links remain accessible even if scripts or local storage fail.
for name in ['index.html', 'textbook-study.html', 'quiz.html', 'multi.html', 'textbook.html', 'chapter-1-4.html', 'chapter-7.html', 'chapter-8-9.html', 'chapter-10.html']:
    p = ROOT / name
    html = p.read_text(encoding='utf-8-sig')
    original_html = html
    if '/site-info.css' not in html:
        html = html.replace('</head>', '<link rel="stylesheet" href="/site-info.css"><script defer src="/site-info.js"></script></head>', 1)
    if 'data-policy-links' not in html:
        if name == 'index.html':
            html = html.replace('</body>', footer() + '</body>', 1)
        elif name == 'textbook-study.html':
            marker = '<p class="home-footer">학습 기록은 이 브라우저에 자동 저장됩니다. 노트의 교재 쪽수를 누르면 해당 페이지가 열립니다.</p>'
            assert marker in html
            html = html.replace(marker, marker + footer())
        elif name in ['quiz.html', 'multi.html', 'textbook.html']:
            html = html.replace('</footer>', footer() + '</footer>', 1)
        else:
            marker = '</main></div><div id="toast"'
            assert marker in html
            html = html.replace(marker, footer(top=True) + marker, 1)
    if html != original_html:
        p.write_text(html, encoding='utf-8')
print('Created four notice/help pages and linked all eight study surfaces.')
