// routes/personnelRoutes.js
const express = require('express');
const router = express.Router();
const {
    getAllPersonnel,
    getPersonnelById,
    createPersonnel,
    updatePersonnel,
    deletePersonnel,
    getStatistics // Імпортуємо статистику
} = require('../controllers/personnelController');
const { protect } = require('../middleware/authMiddleware');

// Захищаємо всі маршрути нижче за допомогою middleware 'protect'
router.use(protect);

// Оскільки роут статистики логічно пов'язаний з персоналом, розмістимо його тут
router.get('/statistics', getStatistics);

router.route('/')
    .get(getAllPersonnel)
    .post(createPersonnel);

router.route('/:id')
    .get(getPersonnelById)
    .put(updatePersonnel)
    .delete(deletePersonnel);

module.exports = router;