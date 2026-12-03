import React, { useState } from 'react'
import "../auth.form.scss"
import { useNavigate,Link } from 'react-router'
import { useAuth } from '../hooks/useAuth'

const Login = () => {

    const {loading,handleLogin}=useAuth()

    const navigate=useNavigate()
    
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")
        const res = await handleLogin({ email, password })
        if (res?.success) {
            navigate('/')
        } else {
            setError(res?.message || "Invalid email or password")
        }
    }
    if (loading) {
        return (<main><h1>Loading....</h1></main>)
    }


    return (
        <main>
            <div className="form-container">
                <h1>Login</h1>

                {error && <p style={{ color: "#ff6b6b", fontSize: "0.95rem", margin: "0" }}>{error}</p>}

                <form onSubmit={handleSubmit}>

                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input
                            onChange={(e) => { setEmail(e.target.value) }}
                            type="email" id='email' name='email' placeholder='Enter email address' required />
                    </div>

                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <input
                            onChange={(e) => { setPassword(e.target.value) }}
                            type="password" id='password' name='password' placeholder='Enter your password ' required />
                    </div>

                    <button className='button primary-button'>Login</button>
                </form>

                <p>Don't have an account ? <Link to={"/register"}>Register</Link></p>
            </div>


        </main>
    )
}

export default Login