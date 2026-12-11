import{useEffect,useRef,useState}from'react';
import{Link,NavLink,useLocation,useNavigate}from'react-router-dom';
import{useAuth}from'../lib/auth';
import'./Nav.css';
export default function Nav(){const{pathname}=useLocation();const navigate=useNavigate();const{status,user,signOut}=useAuth();const[menu_open,set_menu_open]=useState(false);const menu_button=useRef<HTMLButtonElement>(null);const light_nav=pathname==='/'||pathname==='/cities'||pathname==='/sign-in';useEffect(()=>{document.documentElement.style.colorScheme=light_nav?'light':'dark';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light_nav?'#f7eee1':'#12100e');},[light_nav]);useEffect(()=>set_menu_open(false),[pathname]);useEffect(()=>{if(!menu_open)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){set_menu_open(false);menu_button.current?.focus();}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[menu_open]);return<header className={`editorial-nav ${light_nav?'editorial-nav--paper':'editorial-nav--dark'} ${menu_open?'is-open':''}`}>
    <Link to="/"className="editorial-nav__brand"aria-label="Marlowby home"translate="no">marlowby</Link>
    <nav className="editorial-nav__links"aria-label="Primary"id="editorial-menu">
      {pathname==='/'?<a href="#inside-the-box"onClick={()=>set_menu_open(false)}>The experience</a>:<NavLink to="/experience">The experience</NavLink>}
      <NavLink to="/cities">Cities</NavLink>
      <NavLink to="/plans"className="editorial-nav__plans">Plans</NavLink>
      {status!=='loading'&&user&&<button type="button"className="editorial-nav__out"onClick={()=>void signOut().then(ok=>{if(ok)navigate('/',{replace:true});})}>Sign out</button>}
    </nav>
    <button className="editorial-nav__menu"type="button"ref={menu_button}aria-label={menu_open?'Close menu':'Open menu'}aria-expanded={menu_open}aria-controls="editorial-menu"onClick={()=>set_menu_open(!menu_open)}><span className="editorial-nav__menu-label" aria-hidden="true"><span>Menu</span><span>Close</span></span><span className="editorial-nav__menu-icon" aria-hidden="true"/></button>
    <Link to={user?.status==='active'?'/dashboard':user?'/subscribe':'/sign-in'}className="editorial-nav__start"><span className="editorial-nav__start-label">{user?.status==='active'?'My boxes':user?'Account':'Sign in'}</span><span aria-hidden="true">↗</span></Link>
  </header>;}
