'use client';

import { FormEvent, useEffect, useState } from 'react';
import liff from '@line/liff';
import { ApiError, request } from '../lib/api';
import { saveSession } from '../lib/session';

type State = 'loading' | 'ready' | 'submitting' | 'success' | 'error';
type AccountType = 'CUSTOMER' | 'PROVIDER';
type TestRole = 'GUEST' | 'CUSTOMER' | 'STAFF' | 'ADMIN';

const roleMenus: Record<TestRole, { title: string; subtitle: string; actions: string[] }> = {
  GUEST: { title: 'เมนูสำหรับผู้เยี่ยมชม', subtitle: 'สำรวจบริการและข้อมูลของเรา', actions: ['เกี่ยวกับเรา', 'บริการของเรา', 'ติดต่อเรา'] },
  CUSTOMER: { title: 'เมนูสำหรับสมาชิก', subtitle: 'จัดการข้อมูลและสิทธิประโยชน์ของคุณ', actions: ['ข้อมูลสมาชิก', 'สิทธิพิเศษ', 'ประวัติการใช้บริการ', 'ติดต่อเจ้าหน้าที่'] },
  STAFF: { title: 'เมนูสำหรับเจ้าหน้าที่', subtitle: 'เครื่องมือสำหรับให้บริการลูกค้า', actions: ['ค้นหาสมาชิก', 'ลงทะเบียนสมาชิก', 'ตรวจสอบสิทธิ์', 'คู่มือการทำงาน'] },
  ADMIN: { title: 'เมนูผู้ดูแลระบบ', subtitle: 'จัดการระบบและติดตามภาพรวม', actions: ['จัดการผู้ใช้งาน', 'จัดการสิทธิ์', 'รายงานภาพรวม', 'ตั้งค่าระบบ'] },
};

export default function Home() {
  const [state, setState] = useState<State>('loading');
  const [token, setToken] = useState('');
  const [inside, setInside] = useState(false);
  const [message, setMessage] = useState('');
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [previewRole, setPreviewRole] = useState<TestRole>('GUEST');
  const [previewMode, setPreviewMode] = useState(false);
  const [registrationPreview, setRegistrationPreview] = useState(false);
  const [providerMenuPreview, setProviderMenuPreview] = useState(false);
  const [providerActionSelected, setProviderActionSelected] = useState(false);
  const [mockSubmitted, setMockSubmitted] = useState(false);
  const [mockResult, setMockResult] = useState<{ firstName: string; lastName: string; phoneNumber: string; detail: string } | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('preview') === 'roles') {
      setPreviewMode(true);
      setState('ready');
      return;
    }
    if (new URLSearchParams(window.location.search).get('preview') === 'registration') {
      setRegistrationPreview(true);
      setState('ready');
      return;
    }
    if (new URLSearchParams(window.location.search).get('preview') === 'provider-menu') {
      setProviderMenuPreview(true);
      setState('ready');
      return;
    }
    const queryType = new URLSearchParams(window.location.search).get('type');
    const pathType = window.location.pathname.endsWith('/customer') ? 'CUSTOMER' : window.location.pathname.endsWith('/provider') ? 'PROVIDER' : null;
    const selectedType = queryType ?? pathType;
    if (selectedType === 'CUSTOMER' || selectedType === 'PROVIDER') setAccountType(selectedType);
    const id = process.env.NEXT_PUBLIC_LIFF_ID;
    if (!id) {
      setMessage('ยังไม่ได้ตั้งค่า LIFF ID');
      setState('error');
      return;
    }
    liff.init({ liffId: id }).then(async () => {
      setInside(liff.isInClient());
      if (!liff.isLoggedIn()) {
        liff.login({ redirectUri: window.location.href });
        return;
      }
      const idToken = liff.getIDToken();
      if (!idToken) {
        setMessage('ไม่พบ LINE ID Token กรุณาเปิดผ่าน LIFF และเข้าสู่ระบบใหม่');
        setState('error');
        return;
      }
      setToken(idToken);
      try {
        // The API verifies this LINE ID token before issuing any application session.
        const response = await request('/auth/line/login', { lineIdToken: idToken });
        if (response.data?.accessToken) saveSession(response.data);
        setMessage('เข้าสู่ระบบสำเร็จ');
        setState('success');
        if (liff.isInClient()) setTimeout(() => liff.closeWindow(), 1800);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          setState('ready');
          return;
        }
        setMessage(error instanceof Error ? error.message : 'เข้าสู่ระบบไม่สำเร็จ');
        setState('error');
      }
    }).catch(error => {
      setMessage(error instanceof Error ? error.message : 'เริ่มต้น LIFF ไม่สำเร็จ');
      setState('error');
    });
  }, []);

  if (previewMode) {
    const menu = roleMenus[previewRole];
    return <main className="preview-page"><section className="preview-shell">
      <div className="brand">LINE OA <span>MEMBERSHIP</span></div>
      <p className="eyebrow">ตัวอย่างหน้าจอสำหรับทดสอบ</p><h1>ทดลองดูเมนูตามบทบาท</h1>
      <p className="intro">เลือกบทบาทเพื่อดูตัวอย่าง rich menu ที่จำลองสำหรับแต่ละประเภทผู้ใช้</p>
      <label>เลือกบทบาทผู้ใช้
        <select value={previewRole} onChange={event => setPreviewRole(event.target.value as TestRole)}>
          {(['GUEST', 'CUSTOMER', 'STAFF', 'ADMIN'] as TestRole[]).map(role => <option key={role} value={role}>{role}</option>)}
        </select>
      </label>
      <div className={`role-menu role-${previewRole.toLowerCase()}`}>
        <div className="menu-heading"><span className="role-pill">{previewRole}</span><h2>{menu.title}</h2><p>{menu.subtitle}</p></div>
        <div className="menu-actions">{menu.actions.map((action, index) => <div className="menu-action" key={action}><span className="action-icon">{['⌂', '◇', '▤', '→'][index % 4]}</span>{action}<span className="action-arrow">›</span></div>)}</div>
        <p className="mock-note">หน้าจอนี้เป็นตัวอย่างจำลองเท่านั้น ไม่ได้เข้าสู่ระบบ LINE หรือเชื่อมต่อ rich menu จริง</p>
      </div>
      <p className="privacy">โหมดพรีวิวทำงานในเบราว์เซอร์และไม่ส่งข้อมูลไปยัง API</p>
    </section></main>;
  }

  if (providerMenuPreview) {
    return <main className="preview-page"><section className="preview-shell registration-preview provider-menu-preview">
      <div className="brand">LINE OA <span>MEMBERSHIP</span></div>
      <p className="eyebrow">จำลองจาก Rich Menu จริง · DEV OA [development OA]</p>
      <h1>แชต LINE OA: ผู้ให้บริการ</h1>
      <p className="intro">ภาพด้านล่างดึงจากเมนู <strong>DEV-PROVIDER</strong> ใน LINE OA dev โดยตรง</p>
      <div className="phone-mockup" aria-label="ตัวอย่างหน้าจอแชต LINE OA">
        <div className="phone-status"><span>9:41</span><span>● ● ●　▰</span></div>
        <div className="chat-header"><span className="chat-back">‹</span><span className="chat-avatar">L</span><span className="chat-title"><strong>LINE OA MEMBERSHIP</strong><small>บัญชีทางการ</small></span><span className="chat-more">⋯</span></div>
        <div className="chat-history"><div className="chat-date">วันนี้</div><div className="chat-bubble">ยินดีต้อนรับ 👋<br />แตะเมนูด้านล่างเพื่อลงทะเบียนผู้ให้บริการ</div><span className="chat-time">9:41</span></div>
        <div className="chat-composer"><span>＋</span><div>ข้อความ</div><span>☻</span><span>▤</span></div>
        <div className="provider-menu-image-wrap">
          <img className="provider-menu-image" src="/provider-rich-menu.png" alt="ภาพ Rich Menu จริง DEV-PROVIDER จาก LINE OA dev" />
          <button className="provider-menu-hotspot" type="button" aria-label="จำลองการแตะเมนูผู้ให้บริการ" onClick={() => setProviderActionSelected(true)} />
        </div>
      </div>
      <p className="mock-disclaimer">ภาพเมนูเป็นภาพจริงจาก OA dev · การแตะในหน้านี้แสดงรายละเอียด action เท่านั้น ไม่เปิด LIFF และไม่เปลี่ยน LINE OA</p>
      <section className="provider-action-card" aria-live="polite">
        <h2>Action ในพื้นที่กด</h2>
        <p><strong>ป้ายกำกับ:</strong> ผู้ให้บริการ</p>
        <p><strong>ชนิด:</strong> URI</p>
        <p><strong>ปลายทาง:</strong> เปิด LIFF ที่เส้นทาง <code>/provider</code> เพื่อจัดการประกาศและดูรายชื่อผู้สมัครของประกาศ</p>
        <p className="provider-action-uri"><strong>URI ปัจจุบัน:</strong> <code>https://liff.line.me/YOUR_LIFF_ID/provider</code></p>
        <p className="mock-note">{providerActionSelected ? 'จำลองการแตะแล้ว: แสดง action เท่านั้น ไม่มีการเปิด URI หรือส่งข้อมูล' : 'แตะภาพเมนูเพื่อจำลองการเลือก action โดยไม่ออกจากหน้านี้'}</p>
      </section>
      <p className="privacy">จำลองเพื่อการตรวจสอบเท่านั้น · ไม่ได้เชื่อมต่อ LINE, LIFF หรือ API และไม่มีการเขียนข้อมูลจริง</p>
    </section></main>;
  }

  if (registrationPreview) {
    return <main className="preview-page"><section className="preview-shell registration-preview">
      <div className="brand">LINE OA <span>MEMBERSHIP</span></div>
      <p className="eyebrow">ตัวอย่างจำลอง · ไม่เชื่อมต่อ LINE</p>
      {mockSubmitted ? <><div className="mark">✓</div><h1>ส่งตัวอย่างสำเร็จ</h1><p className="intro">ข้อมูลนี้อยู่ในหน้าจอจำลองเท่านั้น ไม่มีการบันทึกหรือส่งไปยังระบบ</p><div className="mock-result" aria-label="ผลการส่งตัวอย่าง"><p><strong>ประเภท</strong><span>{accountType === 'PROVIDER' ? 'ผู้ให้บริการ' : 'ผู้ใช้บริการ'}</span></p><p><strong>ชื่อ</strong><span>{mockResult?.firstName} {mockResult?.lastName}</span></p><p><strong>{accountType === 'PROVIDER' ? 'ร้านหรือหน่วยงาน' : 'จังหวัดที่ใช้บริการ'}</strong><span>{mockResult?.detail}</span></p><p><strong>เบอร์โทรศัพท์</strong><span>{mockResult?.phoneNumber || 'ไม่ได้ระบุ'}</span></p></div><button type="button" className="secondary" onClick={() => { setMockSubmitted(false); setMockResult(null); setAccountType(null); }}>เริ่มดู flow อีกครั้ง</button></> : <>
        <h1>แชต LINE OA</h1><p className="intro">ตัวอย่างหน้าจอแชตและ Rich Menu สำหรับเลือกประเภทการสมัคร</p>
        {!accountType ? <>
          <div className="phone-mockup" aria-label="ตัวอย่างจำลองหน้าจอแชต LINE OA">
            <div className="phone-status"><span>9:41</span><span>● ● ●　▰</span></div>
            <div className="chat-header"><span className="chat-back">‹</span><span className="chat-avatar">L</span><span className="chat-title"><strong>LINE OA MEMBERSHIP</strong><small>บัญชีทางการ</small></span><span className="chat-more">⋯</span></div>
            <div className="chat-history"><div className="chat-date">วันนี้</div><div className="chat-bubble">ยินดีต้อนรับ 👋<br />กรุณาเลือกประเภทการสมัครจากเมนูด้านล่าง</div><span className="chat-time">9:41</span></div>
            <div className="chat-composer"><span>＋</span><div>ข้อความ</div><span>☻</span><span>▤</span></div>
            <div className="mock-rich-menu" aria-label="Rich Menu ตัวอย่าง มีสองปุ่ม">
              <div className="mock-menu-choices">
                <button type="button" onClick={() => setAccountType('CUSTOMER')}><span>♡</span>ผู้ใช้บริการ</button>
                <button type="button" className="secondary" onClick={() => setAccountType('PROVIDER')}><span>⌂</span>ผู้ให้บริการ</button>
              </div>
            </div>
          </div>
          <p className="mock-disclaimer">Mockup สำหรับประกอบการดูหน้าจอเท่านั้น · ไม่ใช่ LINE จริง · ไม่ได้เปลี่ยน Rich Menu ใน LINE OA จริง</p>
        </> : <form onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); setMockResult({ firstName: String(data.get('firstName') ?? ''), lastName: String(data.get('lastName') ?? ''), phoneNumber: String(data.get('phoneNumber') ?? ''), detail: String(data.get(accountType === 'PROVIDER' ? 'organization' : 'province') ?? '') }); setMockSubmitted(true); }}>
          <p className="form-kind">แบบฟอร์ม{accountType === 'PROVIDER' ? 'ผู้ให้บริการ' : 'ผู้ใช้บริการ'}</p>
          <p className="mock-form-hint">{accountType === 'PROVIDER' ? 'กรอกข้อมูลผู้ให้บริการเพื่อดูตัวอย่างการสมัคร' : 'กรอกข้อมูลผู้ใช้บริการเพื่อดูตัวอย่างการสมัคร'}</p>
          <label>ชื่อ<input name="firstName" required maxLength={100} placeholder="ชื่อ" /></label>
          <label>นามสกุล<input name="lastName" required maxLength={100} placeholder="นามสกุล" /></label>
          {accountType === 'PROVIDER' && <label>ชื่อร้านหรือหน่วยงาน<input name="organization" required maxLength={120} placeholder="ชื่อร้านหรือหน่วยงาน" /></label>}
          {accountType === 'CUSTOMER' && <label>จังหวัดที่ใช้บริการ<input name="province" required maxLength={80} placeholder="เช่น กรุงเทพมหานคร" /></label>}
          <label>เบอร์โทรศัพท์ <small>(ไม่บังคับ)</small><input name="phoneNumber" type="tel" maxLength={30} placeholder="08x-xxx-xxxx" /></label>
          <button type="submit">ดูผลตัวอย่าง</button>
          <button type="button" className="secondary" onClick={() => setAccountType(null)}>กลับไปเลือกประเภท</button>
        </form>}
        <p className="privacy mock-safety">โหมดจำลองทำงานในเบราว์เซอร์เท่านั้น ปุ่มส่งไม่เรียก API และไม่บันทึกข้อมูล</p>
      </>}
    </section></main>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('submitting');
    setMessage('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await request('/auth/line/register', {
        lineIdToken: token,
        accountType: accountType ?? 'CUSTOMER',
        firstName: data.get('firstName'),
        lastName: data.get('lastName'),
        phoneNumber: data.get('phoneNumber') || undefined,
      });
      if (response.data?.accessToken) saveSession(response.data);
      setMessage('ลงทะเบียนสำเร็จ');
      setState('success');
      if (inside) setTimeout(() => liff.closeWindow(), 1800);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ลงทะเบียนไม่สำเร็จ');
      setState('ready');
    }
  }

  return <main><section className="card"><div className="brand">LINE OA <span>MEMBERSHIP</span></div>
    {state === 'success' ? <><div className="mark">✓</div><h1>{message}</h1><p>{inside ? 'กำลังปิดหน้าต่าง LINE…' : 'ยืนยันตัวตนด้วย LINE สำเร็จ'}</p></> : <>
      <p className="eyebrow">ยินดีต้อนรับ</p><h1>สมัครสมาชิก</h1><p className="intro">กรอกข้อมูลเพื่อเริ่มใช้งานบริการของเรา</p>
      {state === 'loading' ? <p>กำลังเชื่อมต่อ LINE…</p> : state === 'error' ? <p className="error" role="alert">{message}</p> : !accountType ? <div className="account-choices"><p>เลือกประเภทการใช้งาน</p><button type="button" onClick={() => { window.location.href = 'https://liff.line.me/' + process.env.NEXT_PUBLIC_LIFF_ID + '/register/customer'; }}>ผู้ใช้บริการ</button><button type="button" className="secondary" onClick={() => { window.location.href = 'https://liff.line.me/' + process.env.NEXT_PUBLIC_LIFF_ID + '/register/provider'; }}>ผู้ให้บริการ</button><p className="privacy">เลือกประเภทเพื่อเปิดแบบฟอร์มที่ตรงกับการใช้งาน</p></div> : <form onSubmit={submit}>
        <p className="form-kind">{accountType === 'PROVIDER' ? 'แบบฟอร์มผู้ให้บริการ' : 'แบบฟอร์มผู้ใช้บริการ'}</p>
        <label>ชื่อ<input name="firstName" required maxLength={100} placeholder="ชื่อ" /></label>
        <label>นามสกุล<input name="lastName" required maxLength={100} placeholder="นามสกุล" /></label>
        <label>เบอร์โทรศัพท์ <small>(ไม่บังคับ)</small><input name="phoneNumber" type="tel" maxLength={30} placeholder="08x-xxx-xxxx" /></label>
        {message && <p className="error" role="alert">{message}</p>}
        <button disabled={state === 'submitting'}>{state === 'submitting' ? 'กำลังบันทึก…' : 'ยืนยันการลงทะเบียน'}</button>
        <button type="button" className="secondary" onClick={() => setAccountType(null)}>กลับไปเลือกประเภท</button>
        <p className="privacy">ข้อมูลที่ใช้ตอนนี้มีเพียงชื่อ นามสกุล และเบอร์โทรศัพท์ (ไม่บังคับ)</p>
      </form>}
    </>}
  </section></main>;
}
