// Simple API key check — Part 2's server must send this key to access Part 1
const requireApiKey = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'API key required' });
  }

  const key = authHeader.split(' ')[1];

  if (key !== process.env.API_KEY) {
    return res.status(401).json({ message: 'Invalid API key' });
  }

  next();
};

export default requireApiKey;
