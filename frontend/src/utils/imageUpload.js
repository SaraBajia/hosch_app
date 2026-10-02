import api from '../api/axios';

// Adresse du serveur (sans /api), deduite de l'URL reellement utilisee par axios
const getServerUrl = () => {
  const base = String(api.defaults.baseURL || '');

  if (!/^https?:\/\//i.test(base)) {
    return '';
  }

  return base.replace(/\/api\/?$/, '').replace(/\/$/, '');
};

const SERVER_URL = getServerUrl();

// Transforme "/uploads/photos/xxx.jpg" en URL complete
export const getImageUrl = (url) => {
  if (!url) return '';

  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }

  return `${SERVER_URL}${url}`;
};

// Envoie une image au serveur et retourne son chemin ("/uploads/photos/...")
export const uploadImage = async (file) => {
  const formData = new FormData();

  // IMPORTANT : "kind" doit etre ajoute AVANT "file"
  // "photo" est reconnu par le serveur actuel (ancienne et nouvelle version)
  formData.append('kind', 'photo');
  formData.append('file', file);

  const res = await api.post('/upload', formData);

  return res.data.url;
};