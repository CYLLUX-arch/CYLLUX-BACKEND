const bcrypt = require('bcryptjs');
const { createUser, findUserByEmail, updateProfile } = require('../models/user.model');
const generateToken = require('../utils/generateToken');
const { successResponse, errorResponse } = require('../utils/apiResponse');

function generateAvatarDataUrl(name, email) {
  const source = String(name || email || 'Cyllux').trim() || 'Cyllux';
  const words = source.split(/\s+/).filter(Boolean);
  const initials = ((words[0] && words[0][0]) || 'C') + ((words[1] && words[1][0]) || ((words[0] && words[0][1]) || 'Y'));
  const seed = `${name || ''}|${email || ''}`;
  let hash = 0;

  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  }

  const palettes = [
    ['#111827', '#4f46e5'],
    ['#0f172a', '#0f766e'],
    ['#1f2937', '#ca8a04'],
    ['#312e81', '#ec4899'],
    ['#064e3b', '#16a34a'],
    ['#3f3f46', '#ea580c'],
  ];

  const palette = palettes[Math.abs(hash) % palettes.length];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="${source}">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette[0]}"/>
          <stop offset="100%" stop-color="${palette[1]}"/>
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="64" fill="url(#g)"/>
      <circle cx="64" cy="54" r="24" fill="rgba(255,255,255,0.18)"/>
      <path d="M28 112c8-22 26-34 36-34s28 12 36 34" fill="rgba(255,255,255,0.18)"/>
      <text x="64" y="74" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800" fill="#fff" letter-spacing="1">${initials.toUpperCase()}</text>
    </svg>
  `.trim();

  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const existingUser = await findUserByEmail(email);

    if (existingUser) {
      return res.status(409).json(errorResponse('Email already exists'));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarUrl = generateAvatarDataUrl(name, email);
    const user = await createUser({
      name,
      email,
      passwordHash,
      avatarUrl,
    });

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return res.status(201).json(
      successResponse('User registered successfully', {
        user,
        token,
      })
    );
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    let user = await findUserByEmail(email);

    if (!user) {
      return res.status(401).json(errorResponse('Invalid email or password'));
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json(errorResponse('Invalid email or password'));
    }

    if (!user.avatar_url) {
      const avatarUrl = generateAvatarDataUrl(user.name, user.email);
      const updated = await updateProfile(user.id, { avatar_url: avatarUrl });
      user = updated || Object.assign({}, user, { avatar_url: avatarUrl });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return res.json(
      successResponse('Login successful', {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar_url: user.avatar_url,
        },
        token,
      })
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
};
