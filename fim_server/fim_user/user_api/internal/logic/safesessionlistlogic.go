package logic

import (
	"context"
	"errors"
	"fim_server/fim_group/group_models"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
	"golang.org/x/crypto/bcrypt"
)

type SafeSessionListLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewSafeSessionListLogic(ctx context.Context, svcCtx *svc.ServiceContext) *SafeSessionListLogic {
	return &SafeSessionListLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *SafeSessionListLogic) SafeSessionList(req *types.SafeSessionListRequest) (resp *types.SafeSessionListResponse, err error) {
	// 1. 校验 PIN
	var conf user_models.UserConfModel
	err = l.svcCtx.DB.Take(&conf, "user_id = ?", req.UserID).Error
	if err != nil {
		return nil, errors.New("用户配置不存在")
	}
	if conf.SafePin == "" {
		return nil, errors.New("未设置保险箱密码")
	}
	if req.Pin == "" {
		return nil, errors.New("请输入保险箱密码")
	}
	if bcrypt.CompareHashAndPassword([]byte(conf.SafePin), []byte(req.Pin)) != nil {
		return nil, errors.New("保险箱密码错误")
	}

	// 2. 查询保密会话
	var rows []user_models.UserSafeSessionModel
	err = l.svcCtx.DB.Where("user_id = ?", req.UserID).Find(&rows).Error
	if err != nil {
		logx.Error(err)
		return nil, errors.New("查询失败")
	}

	resp = &types.SafeSessionListResponse{}
	if len(rows) == 0 {
		return resp, nil
	}

	// 3. 分类聚合 ID
	var userIDs, groupIDs []uint
	for _, r := range rows {
		switch r.TargetType {
		case "user":
			userIDs = append(userIDs, r.TargetID)
		case "group":
			groupIDs = append(groupIDs, r.TargetID)
		}
	}

	userMap := map[uint]user_models.UserModel{}
	if len(userIDs) > 0 {
		var users []user_models.UserModel
		l.svcCtx.DB.Select("id, nickname, avatar").Where("id in ?", userIDs).Find(&users)
		for _, u := range users {
			userMap[u.ID] = u
		}
	}

	groupMap := map[uint]group_models.GroupModel{}
	if len(groupIDs) > 0 {
		var groups []group_models.GroupModel
		l.svcCtx.DB.Select("id, title, avatar").Where("id in ?", groupIDs).Find(&groups)
		for _, g := range groups {
			groupMap[g.ID] = g
		}
	}

	for _, r := range rows {
		info := types.SafeSessionInfo{
			TargetType: r.TargetType,
			TargetID:   r.TargetID,
		}
		switch r.TargetType {
		case "user":
			if u, ok := userMap[r.TargetID]; ok {
				info.Nickname = u.Nickname
				info.Avatar = u.Avatar
			}
		case "group":
			if g, ok := groupMap[r.TargetID]; ok {
				info.Nickname = g.Title
				info.Avatar = g.Avatar
			}
		}
		resp.List = append(resp.List, info)
	}
	return resp, nil
}
