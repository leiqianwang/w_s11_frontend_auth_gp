const jwt = require('jsonwebtoken')

const thisShouldBeSecret = 'shh'

module.exports = function protect(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader) return next({ status: 401, message: 'Token Required!' })
  
  const token = authHeader.split(' ')[1]
  if (!token) return next({ status: 401, message: 'Token Required!' })
  
  jwt.verify(token, thisShouldBeSecret, (err, decoded) => {
    if (err) return next({ status: 401, message: 'Token invalid' })
    req.decodedJwt = decoded
    next()
  })
}
