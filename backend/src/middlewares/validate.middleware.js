const { errorResponse } = require('../utils/apiResponse');

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json(
        errorResponse(
          error.details.map((item) => item.message).join(', ')
        )
      );
    }

    req.body = value;
    return next();
  };
}

module.exports = validate;
