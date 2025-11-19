// controllers/personnelController.js
const MilitaryPersonnel = require('../models/militaryPersonnelModel');
const mongoose = require('mongoose');

// @desc    Отримати всіх військовослужбовців з пошуком та фільтрацією
// @route   GET /api/personnel
exports.getAllPersonnel = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = '' } = req.query;
        let query = {};

        if (search) {
            query.$or = [
                { lastName: { $regex: search, $options: 'i' } },
                { firstName: { $regex: search, $options: 'i' } },
                { militaryId: { $regex: search, $options: 'i' } }
            ];
        }
        if (status) {
            query.status = status;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const personnel = await MilitaryPersonnel.find(query).limit(parseInt(limit)).skip(skip).sort({ createdAt: -1 });
        const total = await MilitaryPersonnel.countDocuments(query);

        res.json({
            success: true,
            data: personnel,
            pagination: {
                current: parseInt(page),
                pages: Math.ceil(total / parseInt(limit)),
                total: total
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Отримати військовослужбовця за ID
// @route   GET /api/personnel/:id
exports.getPersonnelById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Невірний ID' });
        }
        const personnel = await MilitaryPersonnel.findById(id);
        if (!personnel) {
            return res.status(404).json({ success: false, message: 'Військовослужбовця не знайдено' });
        }
        res.json({ success: true, data: personnel });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Створити нового військовослужбовця
// @route   POST /api/personnel
exports.createPersonnel = async (req, res) => {
    try {
        const personnel = await MilitaryPersonnel.create(req.body);
        res.status(201).json({ success: true, data: personnel });
    } catch (error) {
        if (error.code === 11000) {
            res.status(400).json({ success: false, message: 'Військовий ID вже існує' });
        } else if (error.name === 'ValidationError') {
            res.status(400).json({ success: false, message: error.message });
        } else {
            res.status(500).json({ success: false, message: 'Помилка сервера' });
        }
    }
};

// @desc    Оновити дані військовослужбовця
// @route   PUT /api/personnel/:id
exports.updatePersonnel = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Невірний ID' });
        }
        const updatedPersonnel = await MilitaryPersonnel.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true
        });
        if (!updatedPersonnel) {
            return res.status(404).json({ success: false, message: 'Військовослужбовця не знайдено' });
        }
        res.json({ success: true, data: updatedPersonnel });
    } catch (error) {
        if (error.code === 11000) {
            res.status(400).json({ success: false, message: 'Військовий ID вже існує' });
        } else if (error.name === 'ValidationError') {
            res.status(400).json({ success: false, message: error.message });
        } else {
            res.status(500).json({ success: false, message: 'Помилка сервера' });
        }
    }
};

// @desc    Видалити військовослужбовця
// @route   DELETE /api/personnel/:id
exports.deletePersonnel = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Невірний ID' });
        }
        const personnel = await MilitaryPersonnel.findByIdAndDelete(id);
        if (!personnel) {
            return res.status(404).json({ success: false, message: 'Військовослужбовця не знайдено' });
        }
        res.json({ success: true, message: 'Військовослужбовця видалено успішно' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Помилка сервера' });
    }
};

// @desc    Отримати статистику
// @route   GET /api/personnel/statistics
exports.getStatistics = async (req, res) => {
    try {
        const [
            totalPersonnel, activePersonnel, inactivePersonnel, onLeave, rankStats, unitStats, bloodTypeStats, recentAdditions
        ] = await Promise.all([
            MilitaryPersonnel.countDocuments(),
            MilitaryPersonnel.countDocuments({ status: 'active' }),
            MilitaryPersonnel.countDocuments({ status: 'inactive' }),
            MilitaryPersonnel.countDocuments({ status: 'leave' }),
            MilitaryPersonnel.aggregate([
                { $group: { _id: '$rank', count: { $sum: 1 } } },
                { $sort: { count: -1 } }, { $limit: 5 }
            ]),
            MilitaryPersonnel.aggregate([
                { $group: { _id: '$unit', count: { $sum: 1 } } },
                { $sort: { count: -1 } }, { $limit: 5 }
            ]),
            MilitaryPersonnel.aggregate([
                { $match: { 'medicalInfo.bloodType': { $ne: null, $ne: "" } } },
                { $group: { _id: '$medicalInfo.bloodType', count: { $sum: 1 } } },
                { $sort: { count: -1 } }
            ]),
            MilitaryPersonnel.find().sort({ createdAt: -1 }).limit(5).select('firstName lastName rank createdAt')
        ]);

        res.json({
            success: true,
            data: { total: totalPersonnel, active: activePersonnel, inactive: inactivePersonnel, onLeave, rankStats, unitStats, bloodTypeStats, recentAdditions }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Помилка отримання статистики' });
    }
};