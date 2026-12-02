module.exports = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.code === 11000) {
    status = 400;
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = field === 'vehicleNumber' && String(err.message).includes('parkingrecords')
      ? 'This vehicle already has an active parking record'
      : `Duplicate ${field}: already exists`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
  }
  if (status === 500) console.error(err);
  res.status(status).json({ message });
};
