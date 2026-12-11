import{lazy,Suspense}from'react';
import{Route,Routes,useLocation}from'react-router-dom';
import{MotionConfig}from'motion/react';
import Nav from'./components/Nav';
import Footer from'./components/Footer';
import Home from'./routes/Home';
import Upcoming from'./routes/Upcoming';
import PastBoxes from'./routes/PastBoxes';
import HowItWorks from'./routes/HowItWorks';
import Plans from'./routes/Plans';
import Cities from'./routes/Cities';
import Partners from'./routes/Partners';
import About from'./routes/About';
import SignUp from'./routes/SignUp';
import Experience from'./routes/Experience';
import Credits from'./routes/Credits';
import SignIn from'./routes/SignIn';
// The dashboard and its games load only once someone signs in.
const Dashboard=lazy(()=>import('./routes/Dashboard'));
import{AuthProvider}from'./lib/auth';
export default function App(){const{pathname}=useLocation();const app_shell=pathname==='/dashboard'||pathname.startsWith('/dashboard/');return<MotionConfig reducedMotion="user"><AuthProvider>
      <a className="skip-link"href="#main">Skip to content</a>
      {!app_shell&&<Nav/>}
      <main id="main"tabIndex={-1}>
        <Routes>
          <Route path="/"element={<Home/>}/>
          <Route path="/experience"element={<Experience/>}/>
          <Route path="/credits"element={<Credits/>}/>
          <Route path="/boxes"element={<PastBoxes/>}/>
          <Route path="/how-it-works"element={<HowItWorks/>}/>
          <Route path="/plans"element={<Plans/>}/>
          <Route path="/cities"element={<Cities/>}/>
          <Route path="/partners"element={<Partners/>}/>
          <Route path="/about"element={<About/>}/>
          <Route path="/subscribe"element={<SignUp/>}/>
          <Route path="/sign-in"element={<SignIn/>}/>
          <Route path="/dashboard/*"element={<Suspense fallback={<div aria-busy="true"aria-label="Loading your dashboard"style={{minHeight:'100svh',background:'#f3ead8'}}/>}><Dashboard/></Suspense>}/>
          <Route path="*"element={<Upcoming title="Page not found"notFound/>}/>
        </Routes>
      </main>
      {!app_shell&&<Footer/>}
    </AuthProvider></MotionConfig>;}
